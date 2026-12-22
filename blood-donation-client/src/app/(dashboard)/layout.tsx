import type { Metadata } from "next";
import type { ReactNode } from "react";

import { RootShell } from "@/components/shared/RootShell";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import VenaBloodNetworkChatbot from "@/components/Chatbot/VenaBloodNetworkChatbot";

export const metadata: Metadata = {
  title: "Dashboard | Vena Donor Network",
  description:
    "Manage your blood donation requests, profile, and community impact from the Vena dashboard.",
};

/**
 * Root layout for the dashboard group (own `<html>/<body>`, no public
 * navbar/footer). `DashboardShell` gates on the Better Auth session and
 * renders the role-based sidebar (donor / volunteer / admin).
 */
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <RootShell>
      <DashboardShell>{children}</DashboardShell>
      <VenaBloodNetworkChatbot/>
    </RootShell>
  );
}
