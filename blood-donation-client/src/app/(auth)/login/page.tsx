import { Suspense } from "react";
import type { Metadata } from "next";

import { AuthSidePanel } from "@/components/auth/AuthSidePanel";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign In | Vena Donor Network",
  description:
    "Sign in to respond to urgent hospital matches and manage your donation readiness with Vena Donor Network.",
};

export default function LoginPage() {
  return (
    <section className="grid flex-1 lg:grid-cols-2">
      <AuthSidePanel
        backLabel="Back to home"
        heading={
          <>
            Every Hero Starts{" "}
            <span className="bg-gradient-to-r from-red-300 via-rose-400 to-red-500 bg-clip-text text-transparent">
              With One Act.
            </span>
          </>
        }
        description="Sign in to respond to urgent hospital matches, manage your donation readiness, and support neighbors across your community."
        imageSrc="/images/register-page-or-login-page-img.png"
        imageAlt="Glowing red and clear molecular spheres connected by a network of strands on a dark background"
        imageBadge="Verified Network Active"
        bullets={[]}
        stats={[
          { value: "18,420+", label: "Registered Donors (Demo)" },
          { value: "9,640+", label: "Lives Supported", accent: true },
        ]}
      />

      <div className="flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:px-8 dark:bg-slate-950">
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </div>
    </section>
  );
}
