import { Ticket } from "lucide-react";
import Link from "next/link";
import { categoryOf } from "@/lib/constants";
import { formatAmount, formatEuro } from "@/lib/format";
import { CategoryIcon } from "@/lib/icons";

export type RowExpense = {
  id: number;
  amount: string;
  currency: string;
  category: string;
  note: string;
  amountEur: string;
  country: string | null;
  flag: string | null;
  kind?: string;
  voucherId?: number | null;
  voucherAmount?: string | null;
  voucherIssuer?: string | null;
  voucherCurrency?: string | null;
};

export function ExpenseRow({ expense, detail }: { expense: RowExpense; detail?: string }) {
  const category = categoryOf(expense.category);
  const refund = expense.kind === "refund";
  const voucherUse =
    !refund && expense.voucherAmount && expense.voucherCurrency
      ? `${formatAmount(Number(expense.voucherAmount), expense.voucherCurrency)} from voucher`
      : null;
  const secondary = [detail, expense.note || null, voucherUse].filter(Boolean).join(" · ");
  const href = refund && expense.voucherId ? `/vouchers/${expense.voucherId}` : `/expenses/${expense.id}`;
  return (
    <Link
      href={href}
      className="flex min-h-16 items-center gap-3 px-4 py-2.5"
      aria-label={`${refund ? "Open voucher" : "Edit"} ${category.label} ${formatEuro(Number(expense.amountEur))}`}
    >
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-xl border ${
          refund ? "border-dashed border-brand text-brand" : "border-line text-ink"
        }`}
      >
        {refund ? <Ticket size={18} aria-hidden /> : <CategoryIcon id={category.id} size={18} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">
          {refund ? `${category.label} refund` : category.label}
          {expense.flag ? ` ${expense.flag}` : ""}
        </span>
        {secondary && <span className="block truncate text-xs text-muted">{secondary}</span>}
      </span>
      <span className="tabular text-right">
        <span className={`block text-sm font-semibold ${refund ? "text-brand" : ""}`}>
          {formatEuro(Number(expense.amountEur))}
        </span>
        {expense.currency !== "EUR" && (
          <span className="block text-xs text-muted">
            {formatAmount(Number(expense.amount), expense.currency)}
          </span>
        )}
      </span>
    </Link>
  );
}
