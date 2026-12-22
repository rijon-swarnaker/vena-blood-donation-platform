import type { Metadata } from "next";

import { PaymentStatusPage } from "@/app/(public)/donation/_components/PaymentStatusPage";

export const metadata: Metadata = {
  title: "Payment Canceled | Vena Donor Network",
  description: "Your community funding payment was canceled. No charge was made.",
};

export default async function DonationPaymentCancelPage({
  searchParams,
}: {
  searchParams: Promise<{ session_id?: string; sessionId?: string }>;
}) {
  const { session_id, sessionId } = await searchParams;

  return <PaymentStatusPage variant="cancel" sessionId={session_id ?? sessionId} />;
}
