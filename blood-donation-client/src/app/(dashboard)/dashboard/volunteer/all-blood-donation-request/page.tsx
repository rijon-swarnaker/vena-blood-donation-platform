import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function VolunteerAllBloodDonationRequestsPage() {
  return (
    <RoleGuard allowed={["volunteer"]}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          All Blood Donation Requests
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          All donation requests coming soon.
        </p>
      </div>
    </RoleGuard>
  );
}
