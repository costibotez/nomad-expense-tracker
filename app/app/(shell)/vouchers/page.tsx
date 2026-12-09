import { ArrowLeft, Plus, Ticket } from "lucide-react";
import Link from "next/link";
import { columns, Hero, HeroButton } from "@/components/ui";
import {
  daysBetween,
  formatAmount,
  formatMoney,
  formatShortDate,
} from "@/lib/format";
import { getHome, getVoucherBalances, serverToday } from "@/lib/queries";
import { routes } from "@/lib/routes";
import { requireUser } from "@/lib/session";

function expiry(expiresOn: string | null, today: string) {
  if (!expiresOn) return { text: "No expiry date", urgent: false };
  if (expiresOn < today)
    return { text: `Expired on ${formatShortDate(expiresOn)}`, urgent: true };
  const days = daysBetween(today, expiresOn) - 1;
  if (days === 0) return { text: "Expires today", urgent: true };
  return {
    text: `Expires ${formatShortDate(expiresOn)} · in ${days} ${days === 1 ? "day" : "days"}`,
    urgent: days <= 30,
  };
}

export default async function VouchersPage() {
  const userId = await requireUser();
  const [vouchers, home, today] = await Promise.all([
    getVoucherBalances(userId),
    getHome(userId),
    serverToday(),
  ]);
  const active = vouchers.filter(
    (v) => v.left > 0 && (!v.expiresOn || v.expiresOn >= today),
  );
  const leftHome = active.reduce((sum, v) => sum + v.left / v.rate, 0);
  const refundedHome = vouchers.reduce((sum, v) => sum + v.amount / v.rate, 0);

  return (
    <div className={columns.page}>
      <div className={columns.side}>
        <Hero
          title="Vouchers"
          action={
            <HeroButton href={routes.trip} label="Back to trip">
              <ArrowLeft size={20} aria-hidden />
            </HeroButton>
          }
        >
          <p className="mt-6 text-xs text-hero-muted">Left to spend</p>
          <p className="tabular text-[40px] leading-tight font-semibold tracking-tight">
            {formatMoney(leftHome, home)}
          </p>
          <p className="tabular text-sm text-hero-muted">
            {active.length} {active.length === 1 ? "voucher" : "vouchers"} open
            · {formatMoney(refundedHome, home)} refunded in all
          </p>
        </Hero>

        <p className="px-1 text-sm text-muted">
          A voucher counts as money back, so your totals go down when you add
          it. When you book with it, log the booking as usual and choose the
          voucher under <strong>Paid with a voucher</strong>. The booking counts
          as spending and the voucher balance goes down.
        </p>

        <Link
          href={`${routes.vouchers}/new`}
          className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-accent font-semibold text-accent-ink"
        >
          <Plus size={20} aria-hidden />
          Add a voucher
        </Link>
      </div>

      <div className={columns.main}>
        {vouchers.length === 0 ? (
          <div className="card flex flex-col items-center gap-3 px-6 py-10 text-center">
            <span className="flex size-14 items-center justify-center rounded-full border border-dashed border-brand text-brand">
              <Ticket size={24} aria-hidden />
            </span>
            <p className="font-semibold">No vouchers yet</p>
            <p className="text-sm text-muted">
              Got a voucher instead of a refund for a cancelled flight? Add it
              here.
            </p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {vouchers.map((v) => {
              const { text, urgent } = expiry(v.expiresOn, today);
              const usedShare =
                v.amount > 0 ? Math.min(1, v.used / v.amount) : 0;
              const done = v.left <= 0;
              return (
                <li key={v.id}>
                  <Link
                    href={`${routes.vouchers}/${v.id}`}
                    className={`voucher-ticket block ${done ? "opacity-60" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-3 p-5 pb-4">
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold tracking-[0.18em] text-muted uppercase">
                          Voucher
                        </p>
                        <p className="mt-1 truncate text-lg font-semibold">
                          {v.issuer}
                        </p>
                        {v.note && (
                          <p className="truncate text-xs text-muted">
                            {v.note}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="tabular text-xl font-semibold">
                          {formatAmount(v.left, v.currency)}
                        </p>
                        <p className="tabular text-xs text-muted">
                          left of {formatAmount(v.amount, v.currency)}
                        </p>
                      </div>
                    </div>
                    <div className="voucher-perforation" aria-hidden />
                    <div className="flex flex-col gap-2 px-5 pt-4 pb-5">
                      <div
                        className="h-1.5 rounded-full bg-track"
                        role="progressbar"
                        aria-label={`Used of the ${v.issuer} voucher`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(usedShare * 100)}
                      >
                        <div
                          className="h-full rounded-full bg-brand"
                          style={{ width: `${usedShare * 100}%` }}
                        />
                      </div>
                      <p className="flex justify-between gap-3 text-xs">
                        <span
                          className={
                            urgent && !done
                              ? "font-semibold text-danger"
                              : "text-muted"
                          }
                        >
                          {done ? "Used up" : text}
                        </span>
                        <span className="tabular text-muted">
                          Issued {formatShortDate(v.issuedOn)}
                        </span>
                      </p>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
