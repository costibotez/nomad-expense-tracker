import "server-only";

import { and, eq, sql } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/lib/db";
import { expenses, settings, vouchers } from "@/lib/db/schema";
import { fetchRate } from "@/lib/rates";

export const DEFAULT_HOME_CURRENCY = "EUR";

/** The currency every total of one account is shown in. Read once per request. */
export const getHomeCurrency = cache(async (userId: number): Promise<string> => {
  const [row] = await db.select({ home: settings.homeCurrency }).from(settings).where(eq(settings.id, userId));
  return row?.home ?? DEFAULT_HOME_CURRENCY;
});

/** How many rate lookups run at once while converting. */
const PARALLEL = 6;

/**
 * Makes `next` the home currency and converts every stored amount to it, at the
 * rate of each expense's own day. Nothing changes unless a rate is found for
 * every day: a half converted history would mix two currencies in one total.
 */
export async function changeHomeCurrency(userId: number, next: string): Promise<{ error?: string }> {
  const current = await getHomeCurrency(userId);
  if (next === current) return {};

  const dateRows = await db
    .select({ day: expenses.date })
    .from(expenses)
    .where(eq(expenses.userId, userId))
    .union(db.select({ day: vouchers.issuedOn }).from(vouchers).where(eq(vouchers.userId, userId)));
  const days = [...new Set(dateRows.map((r) => r.day))];

  // `factor` is how many units of the new home currency one unit of the old one buys that day.
  const factors = new Map<string, number>();
  const missing: string[] = [];
  for (let i = 0; i < days.length; i += PARALLEL) {
    const batch = days.slice(i, i + PARALLEL);
    const rates = await Promise.all(batch.map((day) => fetchRate(next, day, current)));
    batch.forEach((day, j) => {
      const rate = rates[j];
      if (rate) factors.set(day, rate);
      else missing.push(day);
    });
  }
  if (missing.length > 0) {
    return {
      error: `Could not find the ${current} to ${next} rate for ${missing.length} ${
        missing.length === 1 ? "day" : "days"
      }. Nothing was changed. Try again later.`,
    };
  }

  await db.transaction(async (tx) => {
    for (const [day, factor] of factors) {
      // A rate per old unit becomes a rate per new unit by dividing by the factor.
      // Amounts paid in the new home currency get a rate of exactly 1.
      const factorSql = sql`${factor.toPrecision(15)}::numeric`;
      await tx
        .update(expenses)
        .set({
          rate: sql`case when ${expenses.currency} = ${next} then 1 else ${expenses.rate} / ${factorSql} end`,
          amountHome: sql`case when ${expenses.currency} = ${next} then ${expenses.amount}
            else round(${expenses.amount} / (${expenses.rate} / ${factorSql}), 2) end`,
        })
        .where(and(eq(expenses.userId, userId), eq(expenses.date, day)));
      await tx
        .update(vouchers)
        .set({ rate: sql`case when ${vouchers.currency} = ${next} then 1 else ${vouchers.rate} / ${factorSql} end` })
        .where(and(eq(vouchers.userId, userId), eq(vouchers.issuedOn, day)));
    }
    await tx
      .insert(settings)
      .values({ id: userId, homeCurrency: next })
      .onConflictDoUpdate({ target: settings.id, set: { homeCurrency: next } });
  });
  return {};
}
