import type { Metadata } from "next";

import { StatusPage } from "@/components/shared/StatusPage";

export const metadata: Metadata = {
  title: "Unauthorized | Vena Donor Network",
  description: "You do not have permission to access this page.",
};

export default function UnauthorizedPage() {
  return (
    <StatusPage
      code="403"
      icon="shield-alert"
      title="Unauthorized Access"
      description="You don't have permission to view this page. If you think this is a mistake, sign in with an account that has the required role."
      primaryAction={{ label: "Go to Home", href: "/" }}
      secondaryAction={{ label: "Sign In", href: "/login" }}
    />
  );
}
