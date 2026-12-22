import type { Metadata } from "next";
import type { ReactNode } from "react";

import { RootShell } from "@/components/shared/RootShell";
import NavBerPage from "@/components/shared/NavBer";
import FooterPage from "@/components/shared/Footer";
import VenaBloodNetworkChatbot from "@/components/Chatbot/VenaBloodNetworkChatbot";

export const metadata: Metadata = {
  title: "Vena Donor Network",
  description:
    "Connecting verified blood donors, hospitals, volunteers, and clinical coordinators with clarity and care.",
};

/**
 * Root layout for all public pages (home, about, donation requests,
 * find donors, funding, …) — navbar + footer included.
 * Every public page must live inside this `(public)` group to get the chrome.
 */
export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <RootShell>
      <NavBerPage />
      <main className="w-full flex-1">{children}</main>
      <VenaBloodNetworkChatbot/>
      <FooterPage />
    </RootShell>
  );
}
