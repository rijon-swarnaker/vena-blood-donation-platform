import type { Metadata } from "next";

import { AboutPageContent } from "@/app/(public)/about/_components/AboutPageContent";
import NetworkImpactSectionPage from "@/components/HomePage/NetworkImpactSection";
import HowItWorksSectionPage from "@/components/HomePage/HowItWorksSection";

export const metadata: Metadata = {
  title: "About Us | Vena Donor Network",
  description:
    "Vena Donor Network connects verified blood donors, hospitals, volunteers, and clinical coordinators with clarity and care.",
};

export default function AboutPage() {
  return (
    <>
      <AboutPageContent />
      <NetworkImpactSectionPage />
      <HowItWorksSectionPage />
    </>
  );
}
