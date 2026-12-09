"use server";

import { randomBytes } from "node:crypto";
import { and, asc, eq, gte, lte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isCorrectPassword, isValidSession, SESSION_COOKIE, sessionToken } from "@/lib/auth";
import { db } from "@/lib/db";
import { DEMO_MODE, DEMO_NOTICE } from "@/lib/demo";
import { expenses, legs, settings, shareLinks, vouchers } from "@/lib/db/schema";
import { isIsoDate } from "@/lib/format";
import { countryByCode, isCurrencyCode } from "@/lib/places";
import { changeHomeCurrency, getHomeCurrency } from "@/lib/home-currency";
import { fetchRate } from "@/lib/rates";
import { parseNumber, saveExpenseInput } from "@/lib/save-expense";
import { CATEGORY_IDS } from "@/lib/constants";
import sampleTrip from "@/lib/sample-trip.json";

export type FormState = { error?: string } | undefined;

async function requireSession() {
  // The live demo has no password. Every action below refuses to change data instead.
  if (DEMO_MODE) return;
  const store = await cookies();
  if (!isValidSession(store.get(SESSION_COOKIE)?.value)) redirect("/login");
}

function text(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

/** In the live demo an action that would change data sends the visitor back with a notice. */
function refuseInDemo(path: string): void {
  if (!DEMO_MODE) return;
  const [base, query] = path.split("?");
  const params = new URLSearchParams(query);
  params.set("demo", "blocked");
  redirect(`${base}?${params}`);
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  if (DEMO_MODE) redirect("/");
  const token = sessionToken();
  if (!token) {
    return { error: "No password is configured. Set APP_PASSWORD in the project settings." };
  }
  if (!isCorrectPassword(text(formData, "password"))) {
    // Slow down guessing.
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "Wrong password." };
  }
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  // A fresh install starts with the walkthrough.
  const [row] = await db.select({ done: settings.setupDoneAt }).from(settings).where(eq(settings.id, 1));
  redirect(row?.done ? "/" : "/setup");
}

/** Step one of the walkthrough. An empty name is fine. */
export async function saveSetupName(formData: FormData) {
  await requireSession();
  if (DEMO_MODE) redirect("/");
  const name = text(formData, "name").slice(0, 40);
  await db.insert(settings).values({ id: 1, name }).onConflictDoUpdate({ target: settings.id, set: { name } });
  const home = text(formData, "homeCurrency");
  // A fresh install has nothing to convert. One that has expenses converts them.
  if (isCurrencyCode(home)) {
    const result = await changeHomeCurrency(home);
    // The rates for existing expenses could not be found: stay on this step and say so.
    if (result.error) redirect(`/setup?step=name&currency=${home}`);
  }
  redirect("/setup?step=trip");
}

/** Fills an empty trip with the sample itinerary, to look around before planning your own. */
export async function loadSampleTrip() {
  await requireSession();
  if (DEMO_MODE) redirect("/");
  const existing = await db.select({ id: legs.id }).from(legs).limit(1);
  if (existing.length === 0) await db.insert(legs).values(sampleTrip);
  revalidatePath("/", "layout");
  redirect("/setup?step=done");
}

/** Ends the walkthrough, whether its steps were filled in or skipped. */
export async function finishSetup() {
  await requireSession();
  if (DEMO_MODE) redirect("/");
  const setupDoneAt = new Date();
  await db
    .insert(settings)
    .values({ id: 1, setupDoneAt })
    .onConflictDoUpdate({ target: settings.id, set: { setupDoneAt } });
  revalidatePath("/", "layout");
  redirect("/");
}

export async function logout() {
  if (DEMO_MODE) redirect("/");
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}

export async function saveExpense(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  if (DEMO_MODE) return { error: DEMO_NOTICE };

  const id = text(formData, "id");
  const result = await saveExpenseInput({
    id,
    amount: text(formData, "amount"),
    currency: text(formData, "currency"),
    category: text(formData, "category"),
    date: text(formData, "date"),
    note: text(formData, "note"),
    legId: text(formData, "legId"),
    rate: text(formData, "rate"),
    voucherId: text(formData, "voucherId"),
    voucherAmount: text(formData, "voucherAmount"),
  });
  if ("error" in result) return { error: result.error };

  revalidatePath("/", "layout");
  redirect(id ? "/expenses" : `/?saved=${result.id}`);
}

/**
 * Adds a copy of an expense dated today: same amount, currency, category and
 * note. The trip leg and the exchange rate follow the new date.
 */
export async function repeatExpense(formData: FormData) {
  await requireSession();
  refuseInDemo("/");
  const id = Number(text(formData, "id"));
  const dateRaw = text(formData, "date");
  const date = isIsoDate(dateRaw) ? dateRaw : new Date().toISOString().slice(0, 10);

  const [source] = Number.isInteger(id)
    ? await db.select().from(expenses).where(and(eq(expenses.id, id), eq(expenses.kind, "expense")))
    : [];
  // A voucher refund is not something to repeat.
  if (!source) redirect("/");

  const [leg] = await db
    .select({ id: legs.id })
    .from(legs)
    .where(and(lte(legs.startDate, date), gte(legs.endDate, date)))
    .orderBy(asc(legs.startDate), asc(legs.id))
    .limit(1);

  // Without a rate for the new day the rate of the original expense is close
  // enough, and it can be corrected by editing the copy.
  const amount = Number(source.amount);
  const home = await getHomeCurrency();
  const rate =
    source.currency === home || source.date === date
      ? Number(source.rate)
      : ((await fetchRate(source.currency, date, home)) ?? Number(source.rate));

  const [row] = await db
    .insert(expenses)
    .values({
      date,
      amount: source.amount,
      currency: source.currency,
      category: source.category,
      note: source.note,
      legId: leg?.id ?? null,
      rate: rate.toFixed(12),
      amountHome: (Math.round((amount / rate) * 100) / 100).toFixed(2),
    })
    .returning({ id: expenses.id });

  revalidatePath("/", "layout");
  redirect(`/?saved=${row.id}&repeated=1`);
}

export async function deleteExpense(formData: FormData) {
  await requireSession();
  refuseInDemo(text(formData, "back") === "add" ? "/" : "/expenses");
  const id = Number(text(formData, "id"));
  if (Number.isInteger(id)) {
    const [row] = await db
      .delete(expenses)
      .where(eq(expenses.id, id))
      .returning({ kind: expenses.kind, voucherId: expenses.voucherId });
    // The refund row is the voucher in the totals. Deleting it deletes the voucher too.
    if (row?.kind === "refund" && row.voucherId !== null) {
      await db.update(expenses).set({ voucherAmount: null }).where(eq(expenses.voucherId, row.voucherId));
      await db.delete(vouchers).where(eq(vouchers.id, row.voucherId));
    }
  }
  revalidatePath("/", "layout");
  // Undoing a repeat on the Add screen stays on the Add screen.
  if (text(formData, "back") === "add") redirect("/");
  // A delete from the list keeps the filters that were in use.
  const query = new URLSearchParams();
  for (const key of ["category", "country"]) {
    const value = text(formData, key);
    if (value) query.set(key, value);
  }
  redirect(query.size > 0 ? `/expenses?${query}` : "/expenses");
}

function readLeg(formData: FormData) {
  const country = countryByCode(text(formData, "country"));
  const cities = text(formData, "cities").slice(0, 200);
  const startDate = text(formData, "startDate");
  const endDate = text(formData, "endDate");
  const currency = text(formData, "currency");

  if (!country) return { error: "Choose a country." } as const;
  if (!isIsoDate(startDate) || !isIsoDate(endDate)) return { error: "Choose valid dates." } as const;
  if (endDate < startDate) return { error: "The end date is before the start date." } as const;
  if (!isCurrencyCode(currency)) return { error: "Choose a currency." } as const;

  return {
    values: { country: country.name, flag: country.flag, cities, startDate, endDate, currency },
  } as const;
}

export async function saveLeg(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  if (DEMO_MODE) return { error: DEMO_NOTICE };
  const idRaw = text(formData, "id");
  const leg = readLeg(formData);
  if ("error" in leg) return { error: leg.error };

  if (idRaw) {
    const id = Number(idRaw);
    if (!Number.isInteger(id)) return { error: "Unknown trip leg." };
    const updated = await db.update(legs).set(leg.values).where(eq(legs.id, id)).returning({ id: legs.id });
    if (updated.length === 0) return { error: "This leg no longer exists." };
  } else {
    await db.insert(legs).values(leg.values);
  }
  revalidatePath("/", "layout");
  // The walkthrough carries on to its last step.
  redirect(text(formData, "from") === "setup" ? "/setup?step=done" : "/trip");
}

const toDay = (iso: string) => Math.round(Date.parse(`${iso}T00:00:00Z`) / 86_400_000);
const fromDay = (day: number) => new Date(day * 86_400_000).toISOString().slice(0, 10);

/**
 * Puts the legs in a new order, given as every leg id from first to last.
 * The list is ordered by date, so the dates move with the legs: every leg
 * keeps its number of days, the trip starts on the same day and the breaks
 * between legs stay where they were. Expenses stay with their leg.
 */
export async function reorderLegs(ids: number[]) {
  await requireSession();
  // The list is drawn again in its saved order.
  if (DEMO_MODE) return revalidatePath("/trip");
  if (!Array.isArray(ids) || !ids.every((id) => Number.isInteger(id))) return;

  await db.transaction(async (tx) => {
    const current = await tx.select().from(legs).orderBy(asc(legs.startDate), asc(legs.id));
    const byId = new Map(current.map((leg) => [leg.id, leg]));
    // A list that changed in the meantime is left alone and shown again as it is.
    if (ids.length !== current.length || new Set(ids).size !== ids.length || !ids.every((id) => byId.has(id))) return;
    if (ids.every((id, i) => id === current[i].id)) return;

    let start = toDay(current[0].startDate);
    for (let i = 0; i < ids.length; i++) {
      const leg = byId.get(ids[i])!;
      const end = start + toDay(leg.endDate) - toDay(leg.startDate);
      const startDate = fromDay(start);
      const endDate = fromDay(end);
      if (startDate !== leg.startDate || endDate !== leg.endDate) {
        await tx.update(legs).set({ startDate, endDate }).where(eq(legs.id, leg.id));
      }
      if (i + 1 < ids.length) {
        // The break after this place in the list, in days. Legs that overlap give a negative one.
        const gap = toDay(current[i + 1].startDate) - toDay(current[i].endDate);
        // A later leg always starts later, or the order by date would not hold.
        start = Math.max(start + 1, end + gap);
      }
    }
  });
  revalidatePath("/", "layout");
}

/** Expenses of a deleted leg stay, as "not tied to a leg". */
export async function deleteLeg(formData: FormData) {
  await requireSession();
  refuseInDemo("/trip");
  const id = Number(text(formData, "id"));
  if (Number.isInteger(id)) {
    await db.delete(legs).where(eq(legs.id, id));
  }
  revalidatePath("/", "layout");
  redirect("/trip");
}

export async function createShareLink() {
  await requireSession();
  refuseInDemo("/trip");
  // 192 random bits, so a link cannot be guessed.
  await db.insert(shareLinks).values({ token: randomBytes(24).toString("base64url") });
  revalidatePath("/trip");
}

export async function revokeShareLink(formData: FormData) {
  await requireSession();
  refuseInDemo("/trip");
  const id = Number(text(formData, "id"));
  if (Number.isInteger(id)) {
    await db.delete(shareLinks).where(eq(shareLinks.id, id));
  }
  revalidatePath("/trip");
}

/**
 * Saves a voucher and its refund row. The refund row carries the voucher value
 * as a negative amount, so the totals count the money as given back.
 */
export async function saveVoucher(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireSession();
  if (DEMO_MODE) return { error: DEMO_NOTICE };

  const idRaw = text(formData, "id");
  const id = idRaw ? Number(idRaw) : null;
  const issuer = text(formData, "issuer").slice(0, 80);
  const amount = parseNumber(text(formData, "amount"));
  const currency = text(formData, "currency");
  const issuedOn = text(formData, "issuedOn");
  const expiresOn = text(formData, "expiresOn");
  const category = text(formData, "category");
  const legRaw = text(formData, "legId");
  const note = text(formData, "note").slice(0, 300);
  const rateRaw = text(formData, "rate");

  if (!issuer) return { error: "Enter who gave you the voucher." };
  if (!Number.isFinite(amount) || amount <= 0) return { error: "Enter the value of the voucher." };
  if (amount >= 1e13) return { error: "That amount is too large." };
  if (!isCurrencyCode(currency)) return { error: "Choose a currency." };
  if (!isIsoDate(issuedOn)) return { error: "Choose the day you got the voucher." };
  if (expiresOn && !isIsoDate(expiresOn)) return { error: "Choose a valid expiry date." };
  if (expiresOn && expiresOn < issuedOn) return { error: "The voucher expires before it was issued." };
  if (!CATEGORY_IDS.includes(category)) return { error: "Choose what the refund was for." };
  if (id !== null && !Number.isInteger(id)) return { error: "Unknown voucher." };

  let legId: number | null = null;
  if (legRaw) {
    legId = Number(legRaw);
    const [leg] = Number.isInteger(legId) ? await db.select({ id: legs.id }).from(legs).where(eq(legs.id, legId)) : [];
    if (!leg) return { error: "Choose a valid trip leg." };
  }

  let rate: number | null;
  const home = await getHomeCurrency();
  if (currency === home) rate = 1;
  else if (rateRaw) {
    rate = parseNumber(rateRaw);
    if (!Number.isFinite(rate) || rate <= 0) return { error: "The exchange rate must be above zero." };
  } else {
    rate = await fetchRate(currency, issuedOn, home);
    if (!rate) return { error: `Could not look up the ${currency} rate. Type how many ${currency} one ${home} buys.` };
  }

  if (id !== null) {
    const [usedRow] = await db
      .select({ used: sql<string>`coalesce(sum(${expenses.voucherAmount}), 0)` })
      .from(expenses)
      .where(and(eq(expenses.voucherId, id), eq(expenses.kind, "expense")));
    const used = Number(usedRow?.used ?? 0);
    if (amount + 0.005 < used) {
      return { error: `Bookings already used ${used.toFixed(2)} ${currency} of this voucher.` };
    }
  }

  const voucherValues = {
    issuer,
    currency,
    amount: amount.toFixed(2),
    rate: rate.toFixed(12),
    issuedOn,
    expiresOn: expiresOn || null,
    note,
  };
  const refundValues = {
    kind: "refund",
    date: issuedOn,
    amount: (-amount).toFixed(2),
    currency,
    category,
    note: `Voucher from ${issuer}`,
    legId,
    rate: rate.toFixed(12),
    amountHome: (-Math.round((amount / rate) * 100) / 100).toFixed(2),
  };

  const missing = await db.transaction(async (tx) => {
    let voucherId = id;
    if (voucherId === null) {
      const [row] = await tx.insert(vouchers).values(voucherValues).returning({ id: vouchers.id });
      voucherId = row.id;
    } else {
      const updated = await tx.update(vouchers).set(voucherValues).where(eq(vouchers.id, voucherId)).returning({ id: vouchers.id });
      if (updated.length === 0) return true;
    }
    const refund = await tx
      .update(expenses)
      .set(refundValues)
      .where(and(eq(expenses.voucherId, voucherId), eq(expenses.kind, "refund")))
      .returning({ id: expenses.id });
    if (refund.length === 0) await tx.insert(expenses).values({ ...refundValues, voucherId });
    return false;
  });
  if (missing) return { error: "This voucher no longer exists." };

  revalidatePath("/", "layout");
  redirect("/vouchers");
}

/** Removes a voucher and its refund. Bookings paid with it stay, without the voucher. */
export async function deleteVoucher(formData: FormData) {
  await requireSession();
  refuseInDemo("/vouchers");
  const id = Number(text(formData, "id"));
  if (Number.isInteger(id)) {
    await db.transaction(async (tx) => {
      await tx.delete(expenses).where(and(eq(expenses.voucherId, id), eq(expenses.kind, "refund")));
      await tx.update(expenses).set({ voucherAmount: null }).where(eq(expenses.voucherId, id));
      await tx.delete(vouchers).where(eq(vouchers.id, id));
    });
  }
  revalidatePath("/", "layout");
  redirect("/vouchers");
}

/**
 * Changes the currency every total is shown in. Every expense and voucher is
 * converted at the rate of its own day, or nothing changes at all.
 */
export async function saveHomeCurrency(_prev: FormState, formData: FormData): Promise<FormState & { done?: string }> {
  await requireSession();
  if (DEMO_MODE) return { error: DEMO_NOTICE };
  const next = text(formData, "homeCurrency");
  if (!isCurrencyCode(next)) return { error: "Choose a currency." };
  const result = await changeHomeCurrency(next);
  if (result.error) return { error: result.error };
  revalidatePath("/", "layout");
  return { done: next };
}
