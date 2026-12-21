import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { DonorFundingList } from "@/app/(dashboard)/dashboard/_components/DonorFundingList";

export default function DonorFundingPage() {
  return (
    <RoleGuard allowed={["donor"]}>
      <DonorFundingList />
    </RoleGuard>
  );
}
