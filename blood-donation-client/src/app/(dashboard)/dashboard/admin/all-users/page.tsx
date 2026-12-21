import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function AllUsersPage() {
  return (
    <RoleGuard allowed={["admin"]}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          All Users
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          User management coming soon.
        </p>
      </div>
    </RoleGuard>
  );
}
