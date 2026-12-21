import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { AllUsersList } from "@/app/(dashboard)/dashboard/_components/AllUsersList";

export default function AllUsersPage() {
  return (
    <RoleGuard allowed={["admin"]}>
      <AllUsersList />
    </RoleGuard>
  );
}
