import "server-only";

import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { expenses, vouchers } from "@/lib/db/schema";

const used = sql<string>`coalesce(sum(${expenses.voucherAmount}) filter (where ${expenses.kind} = 'expense'), 0)`;

export type VoucherBalance = {
  id: number;
  issuer: string;
  currency: string;
  amount: number;
  used: number;
  left: number;
  rate: number;
  issuedOn: string;
  expiresOn: string | null;
  note: string;
};

/** Every voucher with what is left on it, the ones that expire first at the top. */
export async function voucherBalances(userId: number): Promise<VoucherBalance[]> {
  const rows = await db
    .select({
      id: vouchers.id,
      issuer: vouchers.issuer,
      currency: vouchers.currency,
      amount: vouchers.amount,
      rate: vouchers.rate,
      issuedOn: vouchers.issuedOn,
      expiresOn: vouchers.expiresOn,
      note: vouchers.note,
      used,
    })
    .from(vouchers)
    .leftJoin(expenses, eq(expenses.voucherId, vouchers.id))
    .where(eq(vouchers.userId, userId))
    .groupBy(vouchers.id)
    .orderBy(sql`${vouchers.expiresOn} asc nulls last`, asc(vouchers.issuedOn), asc(vouchers.id));
  return rows.map((r) => {
    const amount = Number(r.amount);
    const spent = Number(r.used);
    return {
      ...r,
      amount,
      used: spent,
      left: Math.max(0, Math.round((amount - spent) * 100) / 100),
      rate: Number(r.rate),
    };
  });
}

/** What is left on a voucher, leaving out what one expense already took from it. */
export async function voucherLeft(userId: number, voucherId: number, exceptExpenseId: number | null) {
  const [voucher] = await db
    .select()
    .from(vouchers)
    .where(and(eq(vouchers.id, voucherId), eq(vouchers.userId, userId)));
  if (!voucher) return null;
  const others = exceptExpenseId === null
    ? and(eq(expenses.voucherId, voucherId), eq(expenses.kind, "expense"))
    : and(eq(expenses.voucherId, voucherId), eq(expenses.kind, "expense"), sql`${expenses.id} <> ${exceptExpenseId}`);
  const [row] = await db
    .select({ total: sql<string>`coalesce(sum(${expenses.voucherAmount}), 0)` })
    .from(expenses)
    .where(others);
  return { voucher, left: Number(voucher.amount) - Number(row.total) };
}

export type FormVoucher = { id: number; issuer: string; currency: string; left: number; rate: number; expiresOn: string | null };

/**
 * Vouchers a booking can still use: not expired and with something left.
 * When editing an expense, its own voucher stays in the list with what it took added back.
 */
export async function usableVouchers(
  userId: number,
  today: string,
  keepId: number | null = null,
  expenseId: number | null = null,
) {
  const all = await voucherBalances(userId);
  const own = keepId !== null && expenseId !== null
    ? await db
        .select({ amount: expenses.voucherAmount })
        .from(expenses)
        .where(and(eq(expenses.id, expenseId), eq(expenses.userId, userId)))
    : [];
  const giveBack = Number(own[0]?.amount ?? 0);
  return all
    .map((v) => (v.id === keepId ? { ...v, left: Math.round((v.left + giveBack) * 100) / 100 } : v))
    .filter((v) => v.id === keepId || (v.left > 0 && (!v.expiresOn || v.expiresOn >= today)))
    .map(({ id, issuer, currency, left, rate, expiresOn }): FormVoucher => ({ id, issuer, currency, left, rate, expiresOn }));
}
