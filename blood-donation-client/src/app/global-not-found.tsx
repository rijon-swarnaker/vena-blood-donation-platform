import type { Metadata } from "next";

import { RootShell } from "@/components/shared/RootShell";
import { StatusPage } from "@/components/shared/StatusPage";

export const metadata: Metadata = {
  title: "404 - Page Not Found | Vena Donor Network",
  description: "The page you are looking for doesn't exist or may have moved.",
};

/**
 * Global 404 for URLs that match no route in any root-layout group
 * (enabled via `experimental.globalNotFound` in next.config.ts).
 * Renders its own <html>/<body> through the shared RootShell.
 */
export default function GlobalNotFound() {
  return (
    <RootShell>
      <StatusPage
        code="404"
        icon="search-x"
        title="Page Not Found"
        description="The page you are looking for doesn't exist or may have moved. Check the URL or head back home."
        primaryAction={{ label: "Go to Home", href: "/" }}
        secondaryAction={{ label: "Donation Requests", href: "/donation-requests" }}
      />
    </RootShell>
  );
}
