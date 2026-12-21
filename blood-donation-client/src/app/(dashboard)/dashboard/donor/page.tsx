import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { DonorDashboardOverview } from "@/app/(dashboard)/dashboard/_components/DonorDashboardOverview";

export default function DonorDashboardPage() {
  return (
    <RoleGuard allowed={["donor"]}>
      <DonorDashboardOverview />
    </RoleGuard>
  );
}
