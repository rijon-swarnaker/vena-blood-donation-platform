import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function VolunteerProfilePage() {
  return (
    <RoleGuard allowed={["volunteer"]}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Profile
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Profile content coming soon.
        </p>
      </div>
    </RoleGuard>
  );
}
