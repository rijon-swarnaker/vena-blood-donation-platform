"use client";

import * as React from "react";

import { StatusPage } from "@/components/shared/StatusPage";

/** Shared error-boundary UI used by every route group's `error.tsx`. */
export function ErrorFallback({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusPage
      code="Error"
      icon="triangle-alert"
      title="Something went wrong"
      description="An unexpected error occurred while loading this page. Please try again — if the problem continues, contact support."
      primaryAction={{ label: "Try Again", onClick: reset }}
      secondaryAction={{ label: "Go to Home", href: "/" }}
    />
  );
}
