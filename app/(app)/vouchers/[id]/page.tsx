import { and, desc, eq } from "drizzle-orm";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { deleteVoucher } from "@/app/actions";
import { ConfirmButton } from "@/components/confirm-button";
import { ExpenseRow } from "@/components/expense-row";
import { HeroButton } from "@/components/ui";
import { VoucherForm } from "@/components/voucher-form";
import { db } from "@/lib/db";
import { expenses, vouchers } from "@/lib/db/schema";
import { formatAmount, formatShortDate } from "@/lib/format";
import { expensesWithLeg, getLegs, serverToday } from "@/lib/queries";
import { getHomeCurrency } from "@/lib/home-currency";

export default async function EditVoucherPage({ params }: PageProps<"/vouchers/[id]">) {
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();

  const [[voucher], [refund], bookings, legs, home] = await Promise.all([
    db.select().from(vouchers).where(eq(vouchers.id, id)),
    db.select().from(expenses).where(and(eq(expenses.voucherId, id), eq(expenses.kind, "refund"))),
    expensesWithLeg()
      .where(and(eq(expenses.voucherId, id), eq(expenses.kind, "expense")))
      .orderBy(desc(expenses.date), desc(expenses.id)),
    getLegs(),
    getHomeCurrency(),
  ]);
  if (!voucher) notFound();
  const used = bookings.reduce((sum, b) => sum + Number(b.voucherAmount ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <VoucherForm
        legs={legs}
        homeCurrency={home}
        serverToday={serverToday()}
        title="Voucher"
        voucher={{ ...voucher, category: refund?.category ?? "flights", legId: refund?.legId ?? null }}
        headerAction={
          <HeroButton href="/vouchers" label="Back to vouchers">
            <ArrowLeft size={20} aria-hidden />
          </HeroButton>
        }
      />

      <section aria-labelledby="bookings-heading">
        <h2 id="bookings-heading" className="mb-2 flex justify-between px-1 text-sm font-medium text-muted">
          <span>Paid with this voucher</span>
          <span className="tabular">{formatAmount(used, voucher.currency)}</span>
        </h2>
        {bookings.length === 0 ? (
          <p className="card px-4 py-6 text-center text-sm text-muted">
            Nothing yet. When you book with it, choose it under Paid with a voucher on the Add screen.
          </p>
        ) : (
          <ul className="card divide-y divide-line">
            {bookings.map((b) => (
              <li key={b.id}>
                <ExpenseRow expense={b} detail={formatShortDate(b.date)} home={home} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <form action={deleteVoucher}>
        <input type="hidden" name="id" value={voucher.id} />
        <ConfirmButton
          message="Delete this voucher? Its refund leaves your totals. Bookings paid with it stay as they are."
          className="min-h-14 w-full rounded-full border border-line bg-surface text-base font-medium text-danger"
        >
          Delete voucher
        </ConfirmButton>
      </form>
    </div>
  );
}
