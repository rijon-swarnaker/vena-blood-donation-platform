import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { CreateDonationRequestForm } from "@/app/(dashboard)/dashboard/_components/CreateDonationRequestForm";

export default function CreateDonationRequestPage() {
  return (
    <RoleGuard allowed={["donor"]}>
      <CreateDonationRequestForm />
    </RoleGuard>
  );
}
