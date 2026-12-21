import type { Metadata } from "next";

import { PublicDonationRequests } from "@/app/(public)/donation-requests/_components/PublicDonationRequests";

export const metadata: Metadata = {
  title: "Blood Donation Requests | Vena Donor Network",
  description:
    "Browse upcoming pending blood donation requests and help patients who need blood today.",
};

export default function DonationRequestPage() {
  return <PublicDonationRequests />;
}
