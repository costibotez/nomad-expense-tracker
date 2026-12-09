import { ArrowLeft } from "lucide-react";
import { HeroButton } from "@/components/ui";
import { VoucherForm } from "@/components/voucher-form";
import { getHome, getLegs, serverToday } from "@/lib/queries";
import { routes } from "@/lib/routes";
import { requireUser } from "@/lib/session";

export default async function NewVoucherPage() {
  const userId = await requireUser();
  const [legs, home, today] = await Promise.all([getLegs(userId), getHome(userId), serverToday()]);
  return (
    <VoucherForm
      legs={legs}
      homeCurrency={home}
      serverToday={today}
      title="Add voucher"
      headerAction={
        <HeroButton href={routes.vouchers} label="Back to vouchers">
          <ArrowLeft size={20} aria-hidden />
        </HeroButton>
      }
    />
  );
}
