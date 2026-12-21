import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { DonorFundingList } from "../../_components/DonorFundingList";

export default function AdminFundingPage() {
  return (
    <RoleGuard allowed={["admin"]}>
      <DonorFundingList />
    </RoleGuard>
  );
}
