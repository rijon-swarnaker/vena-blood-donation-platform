import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";
import { isUserRole } from "@/components/dashboard/dashboard-nav";

/**
 * /dashboard dispatcher: signed-in users land on their role home
 * (/dashboard/donor | /dashboard/volunteer | /dashboard/admin).
 */
export default async function DashboardIndexPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect("/login");
  }

  const role = isUserRole(session.user.role) ? session.user.role : "donor";
  redirect(`/dashboard/${role}`);
}
