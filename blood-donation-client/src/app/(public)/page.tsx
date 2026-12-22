import DonationTrustFeaturesSection from "@/components/HomePage/DonationTrustFeatures";
import HeroSectionPage from "@/components/HomePage/HeroSection";
import HowItWorksSectionPage from "@/components/HomePage/HowItWorksSection";
import NetworkImpactSectionPage from "@/components/HomePage/NetworkImpactSection";
import UrgentDonationRequestsSection from "@/components/HomePage/UrgentDonationRequests";


export default function Home() {
  return (
    <>
    <HeroSectionPage/>
    <NetworkImpactSectionPage/>
    <HowItWorksSectionPage/>
    <UrgentDonationRequestsSection/>
    <DonationTrustFeaturesSection/>
    </>
  );
}
