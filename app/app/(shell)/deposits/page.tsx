import { ArrowLeft, HandCoins, Plus } from "lucide-react";
import Link from "next/link";
import { ExpenseRow } from "@/components/expense-row";
import { ReturnDeposit } from "@/components/return-deposit";
import { columns, Hero, HeroButton } from "@/components/ui";
import { DEPOSIT_CATEGORIES } from "@/lib/constants";
import { depositDue } from "@/lib/deposits";
import { formatAmount, formatMoney, formatShortDate } from "@/lib/format";
import { getDeposits, getHome, serverToday } from "@/lib/queries";
import { routes } from "@/lib/routes";
import { requireUser } from "@/lib/session";

export default async function DepositsPage() {
  const userId = await requireUser();
  const [deposits, home, today] = await Promise.all([getDeposits(userId), getHome(userId), serverToday()]);
  const held = deposits.filter((d) => !d.depositReturnedOn);
  const settled = deposits.filter((d) => d.depositReturnedOn);
  const heldHome = held.reduce((sum, d) => sum + Number(d.amountHome), 0);

  return (
    <div className={columns.page}>
      <div className={columns.side}>
        <Hero
          title="Deposits"
          action={
            <HeroButton href={routes.trip} label="Back to trip">
              <ArrowLeft size={20} aria-hidden />
            </HeroButton>
          }
        >
          <p className="mt-6 text-xs text-hero-muted">To get back</p>
          <p className="tabular text-[40px] leading-tight font-semibold tracking-tight">{formatMoney(heldHome, home)}</p>
          <p className="tabular text-sm text-hero-muted">
            {held.length} {held.length === 1 ? "deposit" : "deposits"} held
          </p>
        </Hero>

        <p className="px-1 text-sm text-muted">
          A deposit counts as spending while someone else holds it. Tap <strong>Got it back</strong> when you check out
          and it leaves your totals. If they kept some of it, open the deposit and enter what you received.
        </p>

        <Link
          href={`${routes.deposits}/new`}
          className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-accent font-semibold text-accent-ink"
        >
          <Plus size={20} aria-hidden />
          Add a deposit
        </Link>
      </div>

      <div className={columns.main}>
        {deposits.length === 0 && (
          <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-full border border-dashed border-brand text-brand">
              <HandCoins size={24} aria-hidden />
            </span>
            <p className="font-semibold">No deposits yet</p>
            <p className="text-sm text-muted">Paid a deposit for a room or a motorbike? Add it here so you remember to get it back.</p>
          </div>
        )}

        {held.length > 0 && (
          <ul className="flex flex-col gap-3">
            {held.map((d) => {
              const { text, urgent } = depositDue(d.depositDueOn, today);
              return (
                <li key={d.id} className="card flex flex-col gap-4 p-5">
                  <Link href={`${routes.deposits}/${d.id}`} className="flex items-start justify-between gap-3">
                    <span className="min-w-0">
                      <span className="block truncate text-lg font-semibold">{d.note}</span>
                      <span className="block truncate text-xs text-muted">
                        {d.flag ? `${d.flag} ` : ""}
                        {DEPOSIT_CATEGORIES.find((c) => c.id === d.category)?.label} · Paid {formatShortDate(d.date)}
                      </span>
                      <span className={`mt-1 block text-xs ${urgent ? "font-semibold text-danger" : "text-muted"}`}>
                        {text}
                      </span>
                    </span>
                    <span className="tabular shrink-0 text-right">
                      <span className="block text-xl font-semibold">{formatAmount(Number(d.amount), d.currency)}</span>
                      {d.currency !== home && (
                        <span className="block text-xs text-muted">{formatMoney(Number(d.amountHome), home)}</span>
                      )}
                    </span>
                  </Link>
                  <ReturnDeposit
                    id={d.id}
                    holder={d.note}
                    amount={Number(d.amount)}
                    currency={d.currency}
                    serverToday={today}
                  />
                </li>
              );
            })}
          </ul>
        )}

        {settled.length > 0 && (
          <section aria-labelledby="settled-heading">
            <h2 id="settled-heading" className="mb-2 px-1 text-sm font-medium text-muted">
              Settled
            </h2>
            <ul className="card divide-y divide-line">
              {settled.map((d) => (
                <li key={d.id}>
                  <ExpenseRow expense={d} detail={formatAmount(Number(d.depositAmount), d.currency)} home={home} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
