import { ArrowLeft } from "lucide-react";
import { DepositForm, type FormDeposit } from "@/components/deposit-form";
import { HeroButton } from "@/components/ui";
import { DEPOSIT_CATEGORY_IDS } from "@/lib/constants";
import { getExpense, getHome, getLegs, serverToday } from "@/lib/queries";
import { routes } from "@/lib/routes";
import { requireUser } from "@/lib/session";

export default async function NewDepositPage({ searchParams }: PageProps<"/app/deposits/new">) {
  const bookingId = Number((await searchParams).expense);
  const userId = await requireUser();
  const [legs, home, today, booking] = await Promise.all([
    getLegs(userId),
    getHome(userId),
    serverToday(),
    Number.isInteger(bookingId) ? getExpense(userId, bookingId) : undefined,
  ]);
  // Opened from a booking, the deposit starts with everything but its amount.
  const start: FormDeposit | undefined = booking && {
    note: booking.note,
    currency: booking.currency,
    amount: "",
    rate: null,
    date: booking.date,
    dueOn: null,
    category: DEPOSIT_CATEGORY_IDS.includes(booking.category) ? booking.category : "other",
    legId: booking.legId,
  };
  return (
    <DepositForm
      legs={legs}
      deposit={start}
      homeCurrency={home}
      serverToday={today}
      title="Add deposit"
      headerAction={
        <HeroButton href={routes.deposits} label="Back to deposits">
          <ArrowLeft size={20} aria-hidden />
        </HeroButton>
      }
    />
  );
}
