import { StatusPage } from "@/components/shared/StatusPage";

export default function PublicNotFound() {
  return (
    <StatusPage
      code="404"
      icon="search-x"
      title="Page Not Found"
      description="The page you are looking for doesn't exist or may have moved. Check the URL or head back home."
      primaryAction={{ label: "Go to Home", href: "/" }}
      secondaryAction={{ label: "Donation Requests", href: "/donation-requests" }}
    />
  );
}
