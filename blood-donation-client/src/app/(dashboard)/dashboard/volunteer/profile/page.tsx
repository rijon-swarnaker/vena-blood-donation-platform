import { RoleGuard } from "@/components/dashboard/RoleGuard";
import { MyProfile } from "@/app/(dashboard)/dashboard/_components/MyProfile";

export default function VolunteerProfilePage() {
  return (
    <RoleGuard allowed={["volunteer"]}>
      <MyProfile />
    </RoleGuard>
  );
}
