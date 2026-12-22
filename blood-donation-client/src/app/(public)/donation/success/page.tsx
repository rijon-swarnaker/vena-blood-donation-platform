import type { Metadata } from "next";

import { PaymentStatusPage } from "@/app/(public)/donation/_components/PaymentStatusPage";

export const metadata: Metadata = {
  title: "Payment Successful | Vena Donor Network",
  description: "Thank you — your community funding contribution was received.",
};

export default async function DonationPaymentSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; sessionId?: string }>;
}) {
  const { session_id, sessionId } = await searchParams;

  return <PaymentStatusPage variant="success" sessionId={session_id ?? sessionId} />;
}
