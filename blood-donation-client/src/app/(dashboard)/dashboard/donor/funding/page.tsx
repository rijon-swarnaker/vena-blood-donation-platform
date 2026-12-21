import { RoleGuard } from "@/components/dashboard/RoleGuard";

export default function DonorFundingPage() {
  return (
    <RoleGuard allowed={["donor"]}>
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Funding
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Funding content coming soon.
        </p>
      </div>
    </RoleGuard>
  );
}
