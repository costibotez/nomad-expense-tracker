import { routes } from "@/lib/routes";
import { HandCoins, Ticket } from "lucide-react";
import Link from "next/link";
import { categoryOf } from "@/lib/constants";
import { formatAmount, formatMoney, formatShortDate } from "@/lib/format";
import { CategoryIcon } from "@/lib/icons";

export type RowExpense = {
  id: number;
  amount: string;
  currency: string;
  category: string;
  note: string;
  amountHome: string;
  country: string | null;
  flag: string | null;
  kind?: string;
  voucherId?: number | null;
  voucherAmount?: string | null;
  voucherIssuer?: string | null;
  voucherCurrency?: string | null;
  depositAmount?: string | null;
  depositReturnedOn?: string | null;
};

/** `home` is the currency totals are shown in. */
export function ExpenseRow({ expense, detail, home }: { expense: RowExpense; detail?: string; home: string }) {
  const category = categoryOf(expense.category);
  const refund = expense.kind === "refund";
  const deposit = expense.kind === "deposit";
  const depositState = !deposit
    ? null
    : expense.depositReturnedOn
      ? `${Number(expense.amount) > 0 ? "Settled" : "Returned"} ${formatShortDate(expense.depositReturnedOn)}`
      : "Held";
  const voucherUse =
    !refund && expense.voucherAmount && expense.voucherCurrency
      ? `${formatAmount(Number(expense.voucherAmount), expense.voucherCurrency)} from voucher`
      : null;
  const secondary = [detail, expense.note || null, depositState, voucherUse].filter(Boolean).join(" · ");
  const href =
    refund && expense.voucherId
      ? `${routes.vouchers}/${expense.voucherId}`
      : `${deposit ? routes.deposits : routes.expenses}/${expense.id}`;
  return (
    <Link
      href={href}
      className="press flex min-h-16 items-center gap-3 px-4 py-2.5"
      aria-label={`${refund ? "Open voucher" : deposit ? "Open deposit" : "Edit"} ${category.label} ${formatMoney(Number(expense.amountHome), home)}`}
    >
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${
          refund || deposit ? "border-dashed border-brand text-brand" : "border-line text-ink"
        }`}
      >
        {refund ? <Ticket size={18} aria-hidden /> : deposit ? <HandCoins size={18} aria-hidden /> : <CategoryIcon id={category.id} size={18} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {refund ? `${category.label} refund` : deposit ? `${category.label} deposit` : category.label}
          {expense.flag ? ` ${expense.flag}` : ""}
        </span>
        {secondary && <span className="block truncate text-xs text-muted">{secondary}</span>}
      </span>
      <span className="tabular text-right">
        <span className={`block text-sm font-semibold ${refund ? "text-brand" : ""}`}>
          {formatMoney(Number(expense.amountHome), home)}
        </span>
        {expense.currency !== home && (
          <span className="block text-xs text-muted">
            {formatAmount(Number(expense.amount), expense.currency)}
          </span>
        )}
      </span>
    </Link>
  );
}
