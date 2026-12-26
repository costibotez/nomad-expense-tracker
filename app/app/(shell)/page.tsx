import Link from "next/link";
import { ExpenseForm } from "@/components/expense-form";
import { ExpenseRow } from "@/components/expense-row";
import { PendingExpenses } from "@/components/pending-expenses";
import { RepeatButton } from "@/components/repeat-button";
import { columns } from "@/components/ui";
import { deleteExpense } from "@/app/actions";
import { categoryOf } from "@/lib/constants";
import { formatAmount, formatMoney, formatShortDate } from "@/lib/format";
import { getExpenseWithLeg, getHome, getLegs, getRecentExpenses, getUsableVouchers, serverToday } from "@/lib/queries";
import { routes } from "@/lib/routes";
import { requireUser } from "@/lib/session";

export default async function AddPage({ searchParams }: PageProps<"/app">) {
  const params = await searchParams;
  const savedId = typeof params.saved === "string" ? Number(params.saved) : NaN;

  const userId = await requireUser();
  const today = await serverToday();
  const [legs, recent, saved, vouchers, home] = await Promise.all([
    getLegs(userId),
    getRecentExpenses(userId, 5),
    Number.isInteger(savedId) ? getExpenseWithLeg(userId, savedId) : undefined,
    getUsableVouchers(userId, today),
    getHome(userId),
  ]);
  const repeated = params.repeated === "1";

  return (
    <div className={columns.page}>
      <div className={columns.side}>
        {/* The key gives a clean form after each save. */}
        <ExpenseForm
          key={saved?.id ?? "new"}
          legs={legs}
          vouchers={vouchers}
          homeCurrency={home}
          serverToday={today}
          title="Add expense"
        />
      </div>

      <div className={columns.main}>
        {saved && (
          <div role="status" className="card flex items-center justify-between gap-3 px-5 py-3 text-sm">
            <p>
              {repeated ? "Added again" : "Saved"} {categoryOf(saved.category).label.toLowerCase()}:{" "}
              <strong className="tabular">{formatAmount(Number(saved.amount), saved.currency)}</strong>
              {saved.currency !== home && (
                <span className="tabular"> ({formatMoney(Number(saved.amountHome), home)})</span>
              )}
            </p>
            {repeated && (
              <form action={deleteExpense}>
                <input type="hidden" name="id" value={saved.id} />
                <input type="hidden" name="back" value="add" />
                <button type="submit" className="min-h-11 px-1 font-semibold underline underline-offset-4">
                  Undo
                </button>
              </form>
            )}
            {!repeated && (saved.category === "accommodation" || saved.category === "transport") && (
              <Link
                href={`${routes.deposits}/new?expense=${saved.id}`}
                className="flex min-h-11 shrink-0 items-center px-1 font-semibold underline underline-offset-4"
              >
                Add its deposit
              </Link>
            )}
          </div>
        )}

        <PendingExpenses home={home} />

        {recent.length > 0 && (
          <section aria-labelledby="recent-heading">
            <h2 id="recent-heading" className="mb-1 px-1 text-sm font-medium text-muted">
              Recently added
            </h2>
            <p className="mb-2 px-1 text-xs text-muted">Tap the arrows to add the same expense again today.</p>
            <ul className="card divide-y divide-line">
              {recent.map((e) => (
                <li key={e.id} className="flex items-center">
                  <div className="min-w-0 flex-1">
                    <ExpenseRow expense={e} detail={formatShortDate(e.date)} home={home} />
                  </div>
                  {e.kind === "expense" ? (
                    <RepeatButton
                      id={e.id}
                      label={`Add ${categoryOf(e.category).label.toLowerCase()} ${formatAmount(Number(e.amount), e.currency)} again today`}
                    />
                  ) : (
                    <span className="mr-2 size-11 shrink-0" aria-hidden />
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
