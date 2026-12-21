"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  ArrowRight,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Droplet,
  HandCoins,
  Users,
  type LucideIcon,
} from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { UserAvatar } from "@/components/shared/UserMenu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

interface VolunteerOverviewStats {
  totalDonors: number;
  totalRequests: number;
  totalFunding: number;
}

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-US").format(value);
}

function StatCard({
  label,
  displayValue,
  hint,
  Icon,
  iconClasses,
}: {
  label: string;
  displayValue: string;
  hint: string;
  Icon: LucideIcon;
  iconClasses: string;
}) {
  return (
    <motion.div
      variants={fadeUpVariants}
      className="rounded-3xl border border-border bg-card p-5 shadow-sm"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm leading-snug font-medium text-muted-foreground">
          {label}
        </p>
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full",
            iconClasses,
          )}
        >
          <Icon aria-hidden="true" className="size-4.5" />
        </span>
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight tabular-nums text-foreground">
        {displayValue}
      </p>
      <p className="mt-1.5 text-xs text-muted-foreground">{hint}</p>
    </motion.div>
  );
}

export function VolunteerDashboardOverview({
  variant = "volunteer",
}: {
  variant?: "volunteer" | "admin";
} = {}) {
  const isAdmin = variant === "admin";
  const reduceMotion = useReducedMotion();
  const { data: session, isPending } = useSession();
  const user = session?.user;
  const displayName = user?.name?.trim() || (isAdmin ? "Admin" : "Volunteer");

  const [stats, setStats] = React.useState<VolunteerOverviewStats | null>(null);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  React.useEffect(() => {
    const controller = new AbortController();

    fetch(
      `${API_BASE_URL}/api/v1/donations/${isAdmin ? "admin" : "volunteer"}-overview`,
      {
      signal: controller.signal,
    })
      .then(async (response) => {
        const payload: unknown = await response.json().catch(() => null);
        if (!response.ok) {
          const message =
            payload &&
            typeof payload === "object" &&
            "message" in payload &&
            typeof payload.message === "string"
              ? payload.message
              : "Failed to load volunteer overview.";
          throw new Error(message);
        }
        const data = (payload as { data?: VolunteerOverviewStats }).data;
        if (!data) throw new Error("Failed to load volunteer overview.");
        setStats(data);
      })
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(
          caught instanceof Error
            ? caught.message
            : "Failed to load volunteer overview.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [reloadNonce, isAdmin]);

  if (isPending || !user) {
    return (
      <div role="status" aria-label="Loading volunteer dashboard" className="space-y-5">
        <div className="h-32 animate-pulse rounded-3xl bg-muted" />
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="h-36 animate-pulse rounded-3xl bg-muted" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
          <div className="h-64 animate-pulse rounded-3xl bg-muted" />
          <div className="h-64 animate-pulse rounded-3xl bg-muted" />
        </div>
      </div>
    );
  }

  const totalDonors = stats?.totalDonors ?? 0;
  const totalRequests = stats?.totalRequests ?? 0;
  const totalFunding = stats?.totalFunding ?? 0;
  const maxValue = Math.max(totalDonors, totalRequests, 1);
  const donorsBarWidth = (totalDonors / maxValue) * 100;
  const requestsBarWidth = (totalRequests / maxValue) * 100;
  const ratioText =
    totalRequests > 0
      ? `${(totalDonors / totalRequests).toFixed(2)} registered donors per blood donation request`
      : "No donation requests submitted yet — the ratio will appear here once requests exist.";

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      className="space-y-6"
    >
      {/* Header */}
      <motion.section
        variants={fadeUpVariants}
        className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
      >
        <div className="min-w-0">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-300">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-teal-500" />
            {isAdmin ? "Admin Dashboard Overview" : "Volunteer Dashboard Overview"}
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            {isAdmin ? (
              <>
                Welcome back,
                <br />
                {displayName}
              </>
            ) : (
              <>Welcome back, {displayName}</>
            )}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
            {isAdmin
              ? "Monitor registered donors, community funding, and blood donation requests across the Vena network."
              : "Coordinate active blood donation requests and keep request statuses updated for patients and donors."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-3 rounded-full border border-border bg-muted/40 py-1.5 pr-5 pl-1.5">
          <UserAvatar user={user} size="lg" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-foreground">
              {user.name}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {user.email}
            </span>
          </span>
        </div>
      </motion.section>

      {error ? (
        <motion.section
          variants={fadeUpVariants}
          className="flex flex-col items-center gap-3 rounded-3xl border border-border bg-card px-6 py-14 text-center shadow-sm"
        >
          <CircleAlert aria-hidden="true" className="size-10 text-red-500" />
          <p role="alert" className="text-sm font-medium text-foreground">
            {error}
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setIsLoading(true);
              setError(null);
              setReloadNonce((nonce) => nonce + 1);
            }}
            className="rounded-lg"
          >
            Retry
          </Button>
        </motion.section>
      ) : (
        <>
          {/* Stats */}
          <div className="grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Total Users (Donors)"
              displayValue={isLoading ? "—" : formatNumber(totalDonors)}
              hint="Registered donors on platform"
              Icon={Users}
              iconClasses="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
            />
            <StatCard
              label="Total Funding"
              displayValue={
                isLoading
                  ? "—"
                  : `$${formatNumber(Math.round(totalFunding))}`
              }
              hint="Community funds contributed"
              Icon={HandCoins}
              iconClasses="bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300"
            />
            <StatCard
              label="Total Blood Donation Requests"
              displayValue={isLoading ? "—" : formatNumber(totalRequests)}
              hint="Total blood requests submitted"
              Icon={Droplet}
              iconClasses="bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400"
            />
          </div>

          {/* Capacity + coordination */}
          <div className="grid items-stretch gap-4 lg:grid-cols-[1.6fr_1fr]">
            <motion.section
              variants={fadeUpVariants}
              aria-label="Donation requests and donor capacity"
              className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Donation Requests &amp; Donor Capacity
                  </h2>
                  <p className="mt-1 max-w-md text-sm text-muted-foreground">
                    Visual comparison of registered donors and total blood
                    donation requests.
                  </p>
                </div>
                <span className="rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
                  Live Ratio
                </span>
              </div>

              <div className="mt-7 space-y-6">
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-medium text-foreground">
                      Total Users (Donors)
                    </p>
                    <p className="text-sm font-semibold text-foreground tabular-nums">
                      {isLoading ? "—" : formatNumber(totalDonors)}
                    </p>
                  </div>
                  <div
                    role="img"
                    aria-label={`${formatNumber(totalDonors)} registered donors`}
                    className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"
                  >
                    <motion.div
                      className="h-full rounded-full bg-slate-900 dark:bg-white"
                      initial={reduceMotion ? false : { width: 0 }}
                      animate={{ width: `${donorsBarWidth}%` }}
                      transition={{ duration: 0.9, ease: "easeOut", delay: 0.2 }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-sm font-medium text-foreground">
                      Total Blood Donation Requests
                    </p>
                    <p className="text-sm font-semibold text-red-600 tabular-nums dark:text-red-400">
                      {isLoading ? "—" : formatNumber(totalRequests)}
                    </p>
                  </div>
                  <div
                    role="img"
                    aria-label={`${formatNumber(totalRequests)} blood donation requests`}
                    className="mt-2 h-2.5 overflow-hidden rounded-full bg-muted"
                  >
                    <motion.div
                      className="h-full rounded-full bg-red-600"
                      initial={reduceMotion ? false : { width: 0 }}
                      animate={{ width: `${requestsBarWidth}%` }}
                      transition={{ duration: 0.9, ease: "easeOut", delay: 0.35 }}
                    />
                  </div>
                </div>
              </div>

              <p className="mt-7 text-sm font-medium text-foreground">
                {isLoading ? "Loading live ratio…" : ratioText}
              </p>
              <Link
                href={
                  isAdmin
                    ? "/dashboard/admin/all-blood-donation-request"
                    : "/dashboard/volunteer/all-blood-donation-request"
                }
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-foreground underline-offset-4 transition-colors hover:text-red-700 hover:underline dark:hover:text-red-400"
              >
                {isAdmin ? "Manage Requests" : "Update Request Statuses"}
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </motion.section>

            <motion.section
              variants={fadeUpVariants}
              aria-label={isAdmin ? "Quick management" : "Volunteer coordination"}
              className="flex flex-col rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
            >
              {isAdmin ? (
                <>
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Quick Management
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    Jump directly to user roles or blood request status
                    management.
                  </p>

                  <div className="mt-auto space-y-3 pt-6">
                    <Link
                      href="/dashboard/admin/all-users"
                      className="group flex items-center gap-3.5 rounded-2xl border border-border bg-muted/40 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-900 text-white transition-transform group-hover:scale-105 dark:bg-white dark:text-slate-900">
                        <Users aria-hidden="true" className="size-5.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-foreground">
                          All Users
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          Block, unblock, or assign roles
                        </span>
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      />
                    </Link>

                    <Link
                      href="/dashboard/admin/all-blood-donation-request"
                      className="group flex items-center gap-3.5 rounded-2xl border border-border bg-muted/40 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                    >
                      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white transition-transform group-hover:scale-105">
                        <ClipboardList aria-hidden="true" className="size-5.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold text-foreground">
                          All Blood Donation Requests
                        </span>
                        <span className="mt-0.5 block text-xs text-muted-foreground">
                          Update status, edit, or remove
                        </span>
                      </span>
                      <ChevronRight
                        aria-hidden="true"
                        className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                      />
                    </Link>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="text-lg font-semibold tracking-tight text-foreground">
                    Volunteer Coordination
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    As a volunteer, you can view all blood donation requests,
                    filter by status, and update donation statuses as they
                    progress.
                  </p>

                  <Link
                    href="/dashboard/volunteer/all-blood-donation-request"
                    className="group mt-auto flex items-center gap-3.5 rounded-2xl border border-border bg-muted/40 p-4 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-white transition-transform group-hover:scale-105">
                      <ClipboardList aria-hidden="true" className="size-5.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-foreground">
                        All Blood Donation Requests
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        View requests &amp; update status
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </>
              )}
            </motion.section>
          </div>
        </>
      )}
    </motion.div>
  );
}

/** Admin variant of the shared overview (same live stats, admin copy/links). */
export function AdminDashboardOverview() {
  return <VolunteerDashboardOverview variant="admin" />;
}
