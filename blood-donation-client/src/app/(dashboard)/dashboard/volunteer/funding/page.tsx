import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { DonorFundingList } from "../../_components/DonorFundingList";

export default function VolunteerFundingPage() {
  return (
    <RoleGuard allowed={["volunteer"]}>
      <DonorFundingList />
    </RoleGuard>
  );
}
