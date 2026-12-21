import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function CreateDonationRequestPage() {
  return (
    <RoleGuard allowed={["donor"]}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Create Donation Request
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create-request form coming soon.
        </p>
      </div>
    </RoleGuard>
  );
}
