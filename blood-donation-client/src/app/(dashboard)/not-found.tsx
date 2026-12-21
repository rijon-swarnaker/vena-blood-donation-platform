import { StatusPage } from "@/components/shared/StatusPage";

export default function DashboardNotFound() {
  return (
    <StatusPage
      code="404"
      icon="search-x"
      title="Page Not Found"
      description="The page you are looking for doesn't exist or may have moved. Check the URL or head back to your dashboard."
      primaryAction={{ label: "Go to Dashboard", href: "/dashboard" }}
      secondaryAction={{ label: "Go to Home", href: "/" }}
    />
  );
}
