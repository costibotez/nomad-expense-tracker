import { and, asc, desc, eq, isNull, sql, type SQL } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { CATEGORY_IDS } from "./constants";
import { db } from "./db";
import { expenses, legs, settings, shareLinks } from "./db/schema";

/*
 * Every read the screens make is cached per account, tagged with userTag, and
 * every action that writes expires that tag. Cached screens are what the
 * bottom bar prefetches, so switching tabs shows the real screen at once
 * instead of waiting for the database. Each query still takes the user id,
 * so one account can never read another's trip.
 */

/** The cache tag on everything read for one account. */
export const userTag = (userId: number) => `user-${userId}`;

function forUser(userId: number) {
  cacheTag(userTag(userId));
  // Writes expire the tag, so this only bounds a write that slipped past it.
  cacheLife("hours");
}

export async function getLegs(userId: number) {
  "use cache";
  forUser(userId);
  return db.select().from(legs).where(eq(legs.userId, userId)).orderBy(asc(legs.startDate), asc(legs.id));
}

/** The user's settings row, or undefined before the walkthrough has saved anything. */
export async function getSettings(userId: number) {
  "use cache";
  forUser(userId);
  const rows = await db.select().from(settings).where(eq(settings.id, userId));
  return rows[0];
}

export const expenseRow = {
  id: expenses.id,
  date: expenses.date,
  amount: expenses.amount,
  currency: expenses.currency,
  category: expenses.category,
  note: expenses.note,
  legId: expenses.legId,
  rate: expenses.rate,
  amountEur: expenses.amountEur,
  country: legs.country,
  flag: legs.flag,
};

/** The user's expenses joined to their leg. Pass extra conditions to narrow it. */
export function expensesWithLeg(userId: number, ...where: Parameters<typeof and>) {
  return db
    .select(expenseRow)
    .from(expenses)
    .leftJoin(legs, eq(expenses.legId, legs.id))
    .where(and(eq(expenses.userId, userId), ...where));
}

/** Value used in filters for expenses that are not tied to a trip leg. */
export const NO_LEG = "none";

/** The expense list, newest first, narrowed by a category and a country when they are set. */
export async function getExpenses(userId: number, category: string, country: string) {
  "use cache";
  forUser(userId);
  const filters: SQL[] = [];
  if (CATEGORY_IDS.includes(category)) filters.push(eq(expenses.category, category));
  if (country === NO_LEG) filters.push(isNull(expenses.legId));
  else if (country) filters.push(eq(legs.country, country));
  return expensesWithLeg(userId, ...filters).orderBy(desc(expenses.date), desc(expenses.id));
}

export async function getRecentExpenses(userId: number, limit: number) {
  "use cache";
  forUser(userId);
  return expensesWithLeg(userId).orderBy(desc(expenses.createdAt), desc(expenses.id)).limit(limit);
}

/** One expense joined to its leg, for the note after saving it. */
export async function getExpenseWithLeg(userId: number, id: number) {
  "use cache";
  forUser(userId);
  const rows = await expensesWithLeg(userId, eq(expenses.id, id));
  return rows[0];
}

/** One expense as stored, for the edit screen. */
export async function getExpense(userId: number, id: number) {
  "use cache";
  forUser(userId);
  const rows = await db.select().from(expenses).where(and(eq(expenses.id, id), eq(expenses.userId, userId)));
  return rows[0];
}

const total = sql<string>`coalesce(sum(${expenses.amountEur}), 0)`;
const count = sql<number>`count(*)::int`;
const month = sql<string>`to_char(${expenses.date}, 'YYYY-MM')`;

/** Euro spent and number of expenses per leg. The null leg holds expenses tied to no leg. */
export async function getLegTotals(userId: number) {
  "use cache";
  forUser(userId);
  return db.select({ legId: expenses.legId, total, count }).from(expenses).where(eq(expenses.userId, userId)).groupBy(expenses.legId);
}

/**
 * Totals per category and per month for one part of the trip: a country, the
 * expenses tied to no leg (NO_LEG) or, with an empty scope, the whole trip.
 */
export async function getScopeTotals(userId: number, scope: string) {
  "use cache";
  forUser(userId);
  const filter = and(
    eq(expenses.userId, userId),
    scope === NO_LEG ? isNull(expenses.legId) : scope ? eq(legs.country, scope) : undefined,
  );
  const [byCategory, byMonth] = await Promise.all([
    db
      .select({ category: expenses.category, total, count })
      .from(expenses)
      .leftJoin(legs, eq(expenses.legId, legs.id))
      .where(filter)
      .groupBy(expenses.category),
    db.select({ month, total }).from(expenses).leftJoin(legs, eq(expenses.legId, legs.id)).where(filter).groupBy(month).orderBy(month),
  ]);
  return { byCategory, byMonth };
}

export async function getShareLinks(userId: number) {
  "use cache";
  forUser(userId);
  return db.select().from(shareLinks).where(eq(shareLinks.userId, userId)).orderBy(desc(shareLinks.createdAt));
}

/**
 * Today in UTC, cached for minutes so a prefetched screen can include it
 * rather than wait for the server. The screens only need the day, and a
 * prefetch only keeps values that stay fresh for at least five minutes.
 */
export async function serverToday() {
  "use cache";
  cacheLife("minutes");
  return new Date().toISOString().slice(0, 10);
}
