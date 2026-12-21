import { DonationDetails } from "@/app/(public)/donations/_components/DonationDetails";

export default async function DonationsViewDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <DonationDetails id={id} />;
}
