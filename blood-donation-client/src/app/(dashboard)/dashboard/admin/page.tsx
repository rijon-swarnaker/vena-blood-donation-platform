import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { AdminDashboardOverview } from "@/app/(dashboard)/dashboard/_components/VolunteerDashboardOverview";

export default function AdminDashboardPage() {
  return (
    <RoleGuard allowed={["admin"]}>
      <AdminDashboardOverview />
    </RoleGuard>
  );
}
