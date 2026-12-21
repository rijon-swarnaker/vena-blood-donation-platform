import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { VolunteerDashboardOverview } from "@/app/(dashboard)/dashboard/_components/VolunteerDashboardOverview";

export default function VolunteerDashboardPage() {
  return (
    <RoleGuard allowed={["volunteer"]}>
      <VolunteerDashboardOverview />
    </RoleGuard>
  );
}
