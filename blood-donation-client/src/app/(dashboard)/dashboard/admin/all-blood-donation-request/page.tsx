import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { AllBloodDonationRequestsList } from "@/app/(dashboard)/dashboard/_components/AllBloodDonationRequestsList";

export default function AdminAllBloodDonationRequestsPage() {
  return (
    <RoleGuard allowed={["admin"]}>
      <AllBloodDonationRequestsList variant="admin" />
    </RoleGuard>
  );
}
