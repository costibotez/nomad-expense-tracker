import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { deleteExpense, reopenDeposit } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { DepositForm } from "@/components/deposit-form";
import { ReturnDeposit } from "@/components/return-deposit";
import { HeroButton } from "@/components/ui";
import { formatAmount, formatDay } from "@/lib/format";
import { getExpense, getHome, getLegs, serverToday } from "@/lib/queries";
import { routes } from "@/lib/routes";
import { requireUser } from "@/lib/session";

export default async function DepositPage({ params }: PageProps<"/app/deposits/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const userId = await requireUser();
  const [deposit, legs, home, today] = await Promise.all([
    getExpense(userId, id),
    getLegs(userId),
    getHome(userId),
    serverToday(),
  ]);
  if (!deposit || deposit.kind !== "deposit") notFound();
  const paid = Number(deposit.depositAmount);
  const kept = Number(deposit.amount);

  return (
    <div className="flex flex-col gap-6">
      <DepositForm
        legs={legs}
        homeCurrency={home}
        serverToday={today}
        title="Deposit"
        deposit={{
          id: deposit.id,
          note: deposit.note,
          currency: deposit.currency,
          amount: String(paid),
          rate: deposit.rate,
          date: deposit.date,
          dueOn: deposit.depositDueOn,
          category: deposit.category,
          legId: deposit.legId,
        }}
        headerAction={
          <HeroButton href={routes.deposits} label="Back to deposits">
            <ArrowLeft size={20} aria-hidden />
          </HeroButton>
        }
      />

      <section aria-labelledby="return-heading" className="card flex flex-col gap-4 p-5">
        <h2 id="return-heading" className="font-semibold">
          {deposit.depositReturnedOn ? "Settled" : "Checking out?"}
        </h2>
        {deposit.depositReturnedOn ? (
          <>
            <p className="tabular text-sm text-muted">
              You got back {formatAmount(paid - kept, deposit.currency)} on {formatDay(deposit.depositReturnedOn)}.
              {kept > 0 && ` They kept ${formatAmount(kept, deposit.currency)}, which stays as spending.`}
            </p>
            <form action={reopenDeposit}>
              <input type="hidden" name="id" value={deposit.id} />
              <button className="min-h-12 w-full rounded-full border border-line font-medium">Not returned yet</button>
            </form>
          </>
        ) : (
          <ReturnDeposit
            // A changed amount starts the field again with the new one.
            key={paid}
            id={deposit.id}
            holder={deposit.note}
            amount={paid}
            currency={deposit.currency}
            serverToday={today}
            details
          />
        )}
      </section>

      <form action={deleteExpense}>
        <input type="hidden" name="id" value={deposit.id} />
        <input type="hidden" name="back" value="deposits" />
        <ConfirmButton
          message="Delete this deposit? It leaves your totals. This cannot be undone."
          className="min-h-14 w-full rounded-full border border-line bg-surface text-base font-medium text-danger"
        >
          Delete deposit
        </ConfirmButton>
      </form>
    </div>
  );
}
