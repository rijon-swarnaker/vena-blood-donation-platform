"use client";

import { motion, useReducedMotion } from "motion/react";
import { CheckCircle2, Fingerprint, Heart, XCircle } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useSession } from "@/lib/auth-client";

interface PaymentStatusPageProps {
  variant: "success" | "cancel";
  sessionId?: string;
}



/** Shared layout for Stripe payment return pages (success / cancel). */
export function PaymentStatusPage({ variant, sessionId }: PaymentStatusPageProps) {
  const reduceMotion = useReducedMotion();
  const isSuccess = variant === "success";
  const { data: session, isPending } = useSession();

  const userRole = session?.user?.role;

  const fundingHref = userRole
    ? `/dashboard/${userRole.toLowerCase()}/funding`
    : "/dashboard/donor/funding";

  return (
    <section className="mx-auto flex w-full max-w-7xl flex-1 items-center justify-center px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="relative w-full max-w-lg overflow-hidden rounded-[2rem] border border-border bg-card shadow-xl shadow-slate-900/5"
      >
        <div
          aria-hidden="true"
          className={cn(
            "h-2 w-full",
            isSuccess
              ? "bg-gradient-to-r from-teal-500 via-emerald-500 to-teal-600"
              : "bg-gradient-to-r from-red-700 via-red-600 to-rose-600",
          )}
        />

        {isSuccess &&
          !reduceMotion &&
          [
            { left: "12%", top: "18%", delay: 0 },
            { left: "84%", top: "24%", delay: 0.4 },
            { left: "20%", top: "72%", delay: 0.8 },
            { left: "76%", top: "68%", delay: 0.2 },
          ].map((dot, index) => (
            <motion.span
              key={index}
              aria-hidden="true"
              className="absolute size-2 rounded-full bg-teal-400/50"
              style={{ left: dot.left, top: dot.top }}
              animate={{ y: [0, -10, 0], opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 3, repeat: Infinity, delay: dot.delay, ease: "easeInOut" }}
            />
          ))}

        <div className="px-6 py-10 text-center sm:px-10 sm:py-12">
          <motion.span
            initial={reduceMotion ? false : { scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 16, delay: 0.1 }}
            className={cn(
              "mx-auto flex size-20 items-center justify-center rounded-full",
              isSuccess
                ? "bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-400"
                : "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400",
            )}
          >
            {isSuccess ? (
              <CheckCircle2 aria-hidden="true" className="size-10" />
            ) : (
              <XCircle aria-hidden="true" className="size-10" />
            )}
          </motion.span>

          <h1 className="mt-6 text-3xl font-bold tracking-tight text-foreground">
            {isSuccess ? "Payment Successful" : "Payment Canceled"}
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
            {isSuccess
              ? "Thank you for your generosity! Your contribution has been received and helps keep lifesaving work moving."
              : "Your payment was canceled and no charge was made. You can try again whenever you're ready — every contribution makes a difference."}
          </p>

          <dl className="mx-auto mt-7 max-w-sm space-y-3 rounded-2xl border border-border bg-muted/40 p-4 text-left">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Status
              </dt>
              <dd
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                  isSuccess
                    ? "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300"
                    : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
                )}
              >
                {isSuccess ? (
                  <CheckCircle2 aria-hidden="true" className="size-3.5" />
                ) : (
                  <XCircle aria-hidden="true" className="size-3.5" />
                )}
                {isSuccess ? "Paid" : "Canceled"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-muted-foreground uppercase">
                <Fingerprint aria-hidden="true" className="size-3.5" />
                Reference ID
              </dt>
              <dd
                className="max-w-44 truncate font-mono text-xs text-foreground"
                title={sessionId ?? undefined}
              >
                {sessionId ?? "—"}
              </dd>
            </div>
          </dl>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href={fundingHref}
              className={cn(
                buttonVariants({ size: "lg" }),
                "h-11 rounded-xl px-6",
                isSuccess &&
                  "bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500",
              )}
            >
              <Heart aria-hidden="true" className="size-4" />
              {isSuccess ? "View My Funding" : "Try Again"}
            </Link>
            <Link
              href="/"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 rounded-xl px-6",
              )}
            >
              Back to Home
            </Link>
          </div>

          <p className="mt-6 text-xs text-muted-foreground">
            {isSuccess
              ? "A receipt will be emailed to you shortly."
              : "No amount has been charged to your account."}
          </p>
        </div>
      </motion.div>
    </section>
  );
}
