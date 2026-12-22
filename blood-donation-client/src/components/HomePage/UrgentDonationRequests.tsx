"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  Activity,
  ArrowRight,
  CalendarDays,
  Clock3,
  Hospital,
  MapPin,
  type LucideIcon,
} from "lucide-react";

import type { BloodRequest } from "../../../types/blood-request";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

type PublicRequest = BloodRequest & { isToday: boolean };

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" } },
};

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
  }).format(date);
}

function formatTime(time: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return time;
  const hour24 = Number(match[1]);
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, "0")}:${match[2]} ${suffix}`;
}

function urgencyFor(request: PublicRequest): {
  label: string;
  Icon: LucideIcon;
  classes: string;
  note: string;
} {
  const at = new Date(`${request.donationDate}T${request.donationTime}:00`);
  const hoursUntil = (at.getTime() - Date.now()) / (60 * 60 * 1000);

  if (hoursUntil <= 6) {
    return {
      label: "Pending · Critical",
      Icon: Activity,
      classes: "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
      note: "Immediate donor needed",
    };
  }
  if (request.isToday) {
    return {
      label: "Pending · Today",
      Icon: Clock3,
      classes: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
      note: "Donor needed today",
    };
  }
  return {
    label: "Pending · Scheduled",
    Icon: CalendarDays,
    classes: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    note: "Scheduled donation",
  };
}

export default function UrgentDonationRequestsSection() {
  const reduceMotion = useReducedMotion();
  const [requests, setRequests] = React.useState<PublicRequest[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    const controller = new AbortController();

    fetch(`${API_BASE_URL}/api/v1/donations/public-requests?page=1&limit=3&sort=soonest`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Failed to load urgent requests.");
        const payload: unknown = await response.json().catch(() => null);
        const data =
          payload && typeof payload === "object" && "data" in payload
            ? (payload as { data?: { requests?: PublicRequest[] } }).data
            : undefined;
        setRequests(data?.requests ?? []);
      })
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setHasError(true);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, []);

  // Dynamic section: render nothing when there is nothing urgent to show.
  if (!isLoading && (hasError || requests.length === 0)) {
    return null;
  }

  return (
    <section aria-labelledby="urgent-requests-heading" className="bg-background">
      <motion.div
        variants={containerVariants}
        initial={reduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
        className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8"
      >
        <motion.div
          variants={fadeUpVariants}
          className="flex flex-wrap items-start justify-between gap-4"
        >
          <div>
            <h2
              id="urgent-requests-heading"
              className="text-3xl font-bold tracking-tight text-foreground"
            >
              Urgent Donation Requests
            </h2>
            <p className="mt-2 text-sm text-muted-foreground sm:text-base">
              Verified hospital requests currently awaiting donor
              confirmation.
            </p>
          </div>
          <Link
            href="/donation-requests"
            className={cn(
              buttonVariants({ variant: "outline", size: "lg" }),
              "h-10 shrink-0 rounded-full px-4",
            )}
          >
            View All Requests
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </motion.div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="h-52 animate-pulse rounded-3xl bg-muted"
                />
              ))
            : requests.map((request, index) => {
                const urgency = urgencyFor(request);
                return (
                  <motion.article
                    key={request._id}
                    variants={fadeUpVariants}
                    whileHover={reduceMotion ? undefined : { y: -4 }}
                    transition={{ delay: reduceMotion ? 0 : index * 0.08 }}
                    className="flex flex-col rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                          urgency.classes,
                        )}
                      >
                        <urgency.Icon aria-hidden="true" className="size-3.5" />
                        {urgency.label}
                      </span>
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white dark:bg-white dark:text-slate-900">
                        {request.bloodGroup}
                      </span>
                    </div>

                    <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground">
                      {request.recipientName}
                    </h3>
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <Hospital aria-hidden="true" className="size-4 shrink-0" />
                      {request.hospitalName}
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground">
                      <MapPin aria-hidden="true" className="size-4 shrink-0" />
                      {request.recipientUpazila}, {request.recipientDistrict}
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-sm text-muted-foreground tabular-nums">
                      <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
                      {formatDate(request.donationDate)} ·{" "}
                      {formatTime(request.donationTime)}
                    </p>

                    <div className="mt-auto flex items-center justify-between gap-3 pt-6">
                      <span className="text-xs font-medium text-muted-foreground">
                        {urgency.note}
                      </span>
                      <Link
                        href={`/donations/${request._id}`}
                        aria-label={`View details for ${request.recipientName}`}
                        className={cn(
                          buttonVariants({ size: "sm" }),
                          "h-9 rounded-full bg-indigo-50 px-4 text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-300 dark:hover:bg-indigo-900",
                        )}
                      >
                        View Details
                      </Link>
                    </div>
                  </motion.article>
                );
              })}
        </div>
      </motion.div>
    </section>
  );
}
