import { routes } from "@/lib/routes";
import { ArrowLeft } from "lucide-react";
import { notFound, redirect } from "next/navigation";
import { deleteExpense } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { ExpenseForm } from "@/components/expense-form";
import { HeroButton } from "@/components/ui";
import { getExpense, getHome, getLegs, getUsableVouchers, serverToday } from "@/lib/queries";
import { requireUser } from "@/lib/session";

export default async function EditExpensePage({ params }: PageProps<"/app/expenses/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const userId = await requireUser();
  const [expense, legs] = await Promise.all([getExpense(userId, id), getLegs(userId)]);
  if (!expense) notFound();
  // A voucher refund is edited with its voucher.
  if (expense.kind === "refund") {
    redirect(expense.voucherId ? `${routes.vouchers}/${expense.voucherId}` : routes.vouchers);
  }
  if (expense.kind === "deposit") redirect(`${routes.deposits}/${expense.id}`);
  const today = await serverToday();
  const [vouchers, home] = await Promise.all([
    getUsableVouchers(userId, today, expense.voucherId, expense.id),
    getHome(userId),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <ExpenseForm
        legs={legs}
        expense={expense}
        vouchers={vouchers}
        homeCurrency={home}
        serverToday={today}
        title="Edit expense"
        headerAction={
          <HeroButton href={routes.expenses} label="Back to expenses">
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
