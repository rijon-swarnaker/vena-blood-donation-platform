import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { MyProfile } from "@/app/(dashboard)/dashboard/_components/MyProfile";

export default function DonorProfilePage() {
  return (
    <RoleGuard allowed={["donor"]}>
      <MyProfile />
    </RoleGuard>
  );
}
