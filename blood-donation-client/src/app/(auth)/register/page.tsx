import type { Metadata } from "next";
import { AuthSidePanel } from "@/components/auth/AuthSidePanel";
import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Become a Donor | Vena Donor Network",
  description:
    "Create your verified blood donor profile in under two minutes with Vena Donor Network.",
};

export default function RegisterPage() {
  return (
    <section className="grid lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-2">
      <AuthSidePanel
        heading={
          <>
            Join a Trusted{" "}
            <span className="bg-gradient-to-r from-red-300 via-rose-400 to-red-500 bg-clip-text text-transparent">
              Lifesaving
            </span>{" "}
            Network.
          </>
        }
        description="Create your donor profile in under two minutes. Your contact details remain private until you choose to confirm a hospital request."
        imageSrc="/images/register-page-or-login-page-img.png"
        imageAlt="Glowing red and clear molecular spheres connected by a network of strands on a dark background"
        bullets={[
          {
            icon: "shield",
            text: "Privacy-first contact masking until match confirmation",
          },
          {
            icon: "calendar",
            text: "Automated 56-day healthy cooldown reminders",
          },
        ]}
      />

      <div className="flex items-center justify-center bg-slate-50 px-4 py-10 sm:px-6 lg:px-8 dark:bg-slate-950">
        <RegisterForm />
      </div>
    </section>
  );
}
