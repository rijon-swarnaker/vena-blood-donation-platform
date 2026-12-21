import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function MyDonationRequestsPage() {
  return (
    <RoleGuard allowed={["donor"]}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Donation Requests
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Your donation requests coming soon.
        </p>
      </div>
    </RoleGuard>
  );
}
