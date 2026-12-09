import { eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { deleteExpense } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { ExpenseForm } from "@/components/expense-form";
import { HeroButton } from "@/components/ui";
import { db } from "@/lib/db";
import { expenses } from "@/lib/db/schema";
import { getLegs, serverToday } from "@/lib/queries";
import { usableVouchers } from "@/lib/vouchers";

export default async function EditExpensePage({ params }: PageProps<"/expenses/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const today = serverToday();
  const [[expense], legs] = await Promise.all([
    db.select().from(expenses).where(eq(expenses.id, id)),
    getLegs(),
  ]);
  if (!expense) notFound();
  // A voucher refund is edited with its voucher.
  if (expense.kind === "refund") redirect(expense.voucherId ? `/vouchers/${expense.voucherId}` : "/vouchers");
  const vouchers = await usableVouchers(today, expense.voucherId, expense.id);

  return (
    <div className="flex flex-col gap-6">
      <ExpenseForm
        legs={legs}
        expense={expense}
        vouchers={vouchers}
        serverToday={today}
        title="Edit expense"
        headerAction={
          <HeroButton href="/expenses" label="Back to expenses">
            <ArrowLeft size={20} aria-hidden />
          </HeroButton>
        }
      />
      <form action={deleteExpense}>
        <input type="hidden" name="id" value={expense.id} />
        <ConfirmButton
          message="Delete this expense? This cannot be undone."
          className="min-h-14 w-full rounded-full border border-line bg-surface text-base font-medium text-danger"
        >
          Delete expense
        </ConfirmButton>
      </form>
    </div>
  );
}
