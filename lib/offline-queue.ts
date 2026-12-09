"use client";

/**
 * Expenses logged without a connection wait here, in the phone's own storage,
 * until they reach the server. The queue survives closing the app.
 */

export type QueuedExpense = {
  clientId: string;
  amount: string;
  currency: string;
  category: string;
  date: string;
  note: string;
  legId: string;
  rate: string;
  /** The home currency when it was queued. A typed rate is relative to it. */
  home?: string;
  voucherId?: string;
  voucherAmount?: string;
  queuedAt: string;
  /** Set when the server refused the expense. It stays until it is discarded. */
  error?: string;
};

export type QueueState = {
  items: QueuedExpense[];
  syncing: boolean;
  /** The session ended while offline. Syncing waits for a new sign in. */
  signedOut: boolean;
};

const KEY = "nomad-expenses:queue";
const EMPTY: QueueState = { items: [], syncing: false, signedOut: false };

let state: QueueState = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function read(): QueuedExpense[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(parsed) ? (parsed as QueuedExpense[]) : [];
  } catch {
    return [];
  }
}

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  state = { ...state, items: read() };
  // Another tab of the app changed the queue.
  window.addEventListener("storage", (event) => {
    if (event.key === KEY) set({ items: read() });
  });
}

function set(patch: Partial<QueueState>) {
  state = { ...state, ...patch };
  if (patch.items) {
    try {
      localStorage.setItem(KEY, JSON.stringify(patch.items));
    } catch {
      // Storage is full or blocked. The queue still lives until the page closes.
    }
  }
  for (const listener of listeners) listener();
}

export function subscribeQueue(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getQueue(): QueueState {
  ensureLoaded();
  return state;
}

export const getServerQueue = () => EMPTY;

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

export function enqueueExpense(expense: Omit<QueuedExpense, "clientId" | "queuedAt">) {
  ensureLoaded();
  const item: QueuedExpense = { ...expense, clientId: newId(), queuedAt: new Date().toISOString() };
  set({ items: [...read(), item] });
  return item;
}

export function discardQueued(clientId: string) {
  ensureLoaded();
  set({ items: read().filter((item) => item.clientId !== clientId) });
}

/** True when a fetch failed because there was no network, not because the server answered. */
export function isNetworkError(error: unknown) {
  return error instanceof TypeError;
}

let running: Promise<number> | null = null;

/**
 * Sends every waiting expense, oldest first. Resolves with how many were saved.
 * It stops at the first network failure and tries again on the next call.
 * An expense whose rate cannot be found yet stays queued without holding up the rest.
 */
export function syncQueue(): Promise<number> {
  ensureLoaded();
  running ??= run().finally(() => {
    running = null;
    set({ syncing: false });
  });
  return running;
}

async function run() {
  let saved = 0;
  set({ syncing: true, signedOut: false });
  for (const item of read()) {
    if (item.error) continue;
    let response: Response;
    try {
      const { clientId, amount, currency, category, date, note, legId, rate, home, voucherId, voucherAmount } = item;
      const body = { clientId, amount, currency, category, date, note, legId, rate, home, voucherId, voucherAmount };
      response = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        cache: "no-store",
      });
    } catch {
      break;
    }
    if (response.status === 201) {
      saved++;
      set({ items: read().filter((i) => i.clientId !== item.clientId) });
    } else if (response.status === 401) {
      set({ signedOut: true });
      break;
    } else if (response.status === 422 || response.status === 400) {
      const json = (await response.json().catch(() => ({}))) as { error?: string };
      const error = json.error || "The server refused this expense.";
      set({ items: read().map((i) => (i.clientId === item.clientId ? { ...i, error } : i)) });
    } else if (response.status === 503) {
      // No rate for this one yet. It waits for the next try, the others go ahead.
      continue;
    } else {
      // The server is not answering properly. Try again later.
      break;
    }
  }
  return saved;
}
