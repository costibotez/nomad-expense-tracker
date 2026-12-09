import "server-only";

import { and, eq } from "drizzle-orm";
import { CATEGORY_IDS } from "@/lib/constants";
import { db } from "@/lib/db";
import { expenses, legs } from "@/lib/db/schema";
import { isIsoDate } from "@/lib/format";
import { isCurrencyCode } from "@/lib/places";
import { getHomeCurrency } from "@/lib/home-currency";
import { fetchRate } from "@/lib/rates";
import { voucherLeft } from "@/lib/vouchers";

/** What the form sends, as plain strings. Empty strings mean "not given". */
export type ExpenseInput = {
  id?: string;
  amount: string;
  currency: string;
  category: string;
  date: string;
  note: string;
  legId: string;
  rate: string;
  /**
   * The home currency the phone knew when the expense was queued offline. A typed
   * rate is relative to it, so it is dropped if the home currency changed since.
   */
  home?: string;
  /** The voucher that paid for part or all of it, and how much it took in the voucher currency. */
  voucherId?: string;
  voucherAmount?: string;
  /** Set only for an expense that was logged offline and is synced later. */
  clientId?: string;
};

/**
 * `retry` marks a failure that may pass later, such as a rate service that
 * did not answer. A queued expense stays in the queue for those.
 */
export type SaveResult = { id: number } | { error: string; retry?: boolean };

/** Accepts both 12.50 and 12,50 and ignores spaces used as thousands separators. */
export function parseNumber(raw: string) {
  const cleaned = raw.replace(/\s/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(cleaned)) return NaN;
  return Number(cleaned);
}

const CLIENT_ID = /^[A-Za-z0-9-]{8,64}$/;

/** Checks an expense, finds its rate when none was typed and saves it. */
export async function saveExpenseInput(userId: number, input: ExpenseInput): Promise<SaveResult> {
  const id = input.id ? Number(input.id) : null;
  const amount = parseNumber(input.amount);
  const { currency, category, date } = input;
  const note = input.note.slice(0, 300);
  const clientId = input.clientId || null;
  const queued = clientId !== null;

  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter an amount above zero." };
  if (amount >= 1e13) return { error: "That amount is too large." };
  if (!isCurrencyCode(currency)) return { error: "Choose a currency." };
  if (!CATEGORY_IDS.includes(category)) return { error: "Choose a category." };
  if (!isIsoDate(date)) return { error: "Choose a valid date." };
  if (id !== null && !Number.isInteger(id)) return { error: "Unknown expense." };
  if (clientId !== null && (id !== null || !CLIENT_ID.test(clientId))) return { error: "Unknown expense." };

  const findQueued = async (key: string) => {
    const [row] = await db
      .select({ id: expenses.id })
      .from(expenses)
      .where(and(eq(expenses.userId, userId), eq(expenses.clientId, key)));
    return row;
  };

  if (clientId !== null) {
    // A sync whose answer was lost on the way is sent again. It must not add the expense twice.
    const existing = await findQueued(clientId);
    if (existing) return { id: existing.id };
  }

  let legId: number | null = null;
  if (input.legId) {
    legId = Number(input.legId);
    const [leg] = Number.isInteger(legId)
      ? await db.select({ id: legs.id }).from(legs).where(and(eq(legs.id, legId), eq(legs.userId, userId)))
      : [];
    if (!leg) {
      // A leg deleted while the phone was offline leaves the expense untied, like any other expense of a deleted leg.
      if (!queued) return { error: "Choose a valid trip leg." };
      legId = null;
    }
  }

  const home = await getHomeCurrency(userId);
  const typedRate = input.home && input.home !== home ? "" : input.rate;
  let rate: number | null;
  if (currency === home) {
    rate = 1;
  } else if (typedRate) {
    rate = parseNumber(typedRate);
    if (!Number.isFinite(rate) || rate <= 0) return { error: "The exchange rate must be above zero." };
  } else {
    rate = await fetchRate(currency, date, home);
    if (!rate) {
      return {
        error: `Could not look up the ${currency} rate. Type how many ${currency} one ${home} buys.`,
        retry: queued,
      };
    }
  }

  const amountHome = Math.round((amount / rate) * 100) / 100;
  if (amountHome >= 1e13) return { error: "That amount is too large." };

  let voucherId: number | null = null;
  let voucherAmount: string | null = null;
  if (input.voucherId) {
    voucherId = Number(input.voucherId);
    const found = Number.isInteger(voucherId) ? await voucherLeft(userId, voucherId, id) : null;
    if (!found) return { error: "That voucher no longer exists." };
    const taken = parseNumber(input.voucherAmount ?? "");
    if (!Number.isFinite(taken) || taken <= 0) return { error: "Enter how much of the voucher you used." };
    // A cent of slack for amounts that were converted between currencies.
    if (taken > found.left + 0.01) {
      return {
        error: `Only ${Math.max(0, found.left).toFixed(2)} ${found.voucher.currency} is left on the ${found.voucher.issuer} voucher.`,
      };
    }
    voucherAmount = Math.min(taken, Math.max(0, found.left)).toFixed(2);
  }

  const values = {
    date,
    amount: amount.toFixed(2),
    currency,
    category,
    note,
    legId,
    rate: rate.toFixed(12),
    amountHome: amountHome.toFixed(2),
    voucherId,
    voucherAmount,
  };

  if (id === null) {
    const [row] = await db
      .insert(expenses)
      .values({ ...values, userId, clientId })
      .onConflictDoNothing({ target: [expenses.userId, expenses.clientId] })
      .returning({ id: expenses.id });
    if (row) return { id: row.id };
    // Two syncs of the same expense ran at once and the other one saved it.
    const existing = clientId === null ? undefined : await findQueued(clientId);
    return existing ? { id: existing.id } : { error: "Could not save the expense.", retry: true };
  }

  // A voucher refund is changed on its voucher page, never here.
  const updated = await db
    .update(expenses)
    .set(values)
    .where(and(eq(expenses.id, id), eq(expenses.userId, userId), eq(expenses.kind, "expense")))
    .returning({ id: expenses.id });
  if (updated.length === 0) return { error: "This expense no longer exists." };
  return { id };
}
