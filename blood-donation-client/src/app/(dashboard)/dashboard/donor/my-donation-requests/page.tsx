import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { MyDonationRequests } from "@/app/(dashboard)/dashboard/_components/MyDonationRequests";

export default function MyDonationRequestsPage() {
  return (
    <RoleGuard allowed={["donor"]}>
      <MyDonationRequests />
    </RoleGuard>
  );
}
