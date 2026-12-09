import { ArrowLeft } from "lucide-react";
import { HeroButton } from "@/components/ui";
import { VoucherForm } from "@/components/voucher-form";
import { getLegs, serverToday } from "@/lib/queries";
import { getHomeCurrency } from "@/lib/home-currency";

export default async function NewVoucherPage() {
  const [legs, home] = await Promise.all([getLegs(), getHomeCurrency()]);
  return (
    <VoucherForm
      legs={legs}
      homeCurrency={home}
      serverToday={serverToday()}
      title="Add voucher"
      headerAction={
        <HeroButton href="/vouchers" label="Back to vouchers">
          <ArrowLeft size={20} aria-hidden />
        </HeroButton>
      }
    />
  );
}
