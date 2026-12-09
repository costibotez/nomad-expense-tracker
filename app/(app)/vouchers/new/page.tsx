import { ArrowLeft } from "lucide-react";
import { HeroButton } from "@/components/ui";
import { VoucherForm } from "@/components/voucher-form";
import { getLegs, serverToday } from "@/lib/queries";

export default async function NewVoucherPage() {
  const legs = await getLegs();
  return (
    <VoucherForm
      legs={legs}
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
