import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function VolunteerDashboardPage() {
  return (
    <RoleGuard allowed={["volunteer"]}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Dashboard Overview
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Overview content coming soon.
        </p>
      </div>
    </RoleGuard>
  );
}
