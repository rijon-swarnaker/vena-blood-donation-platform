import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { MyProfile } from "@/app/(dashboard)/dashboard/_components/MyProfile";

export default function AdminProfilePage() {
  return (
    <RoleGuard allowed={["admin"]}>
      <MyProfile />
    </RoleGuard>
  );
}
