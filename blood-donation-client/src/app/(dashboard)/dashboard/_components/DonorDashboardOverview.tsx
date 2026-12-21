"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { toast } from "sonner";
import {
  Activity,
  Ban,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Droplet,
  Eye,
  Files,
  Heart,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  UserRound,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import {
  type BloodRequest,
  type BloodRequestStatus,
} from "../../../../../types/blood-request";
import { useSession } from "@/lib/auth-client";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

interface RecentRequestsResponse {
  requests: BloodRequest[];
  total: number;
  counts: Record<BloodRequestStatus, number> & { all: number };
}

const STATUS_BADGES: Record<
  BloodRequestStatus,
  { label: string; Icon: LucideIcon; classes: string }
> = {
  pending: {
    label: "Pending",
    Icon: Clock3,
    classes: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  inprogress: {
    label: "In Progress",
    Icon: Activity,
    classes: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
  },
  done: {
    label: "Done",
    Icon: CheckCircle2,
    classes: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300",
  },
  canceled: {
    label: "Canceled",
    Icon: XCircle,
    classes: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  },
};

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

function formatDate(value: string) {
  const date = new Date(`${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "short",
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

function StatCard({
  label,
  value,
  hint,
  Icon,
  iconClasses,
  hintClasses,
}: {
  label: string;
  value: number;
  hint: string;
  Icon: LucideIcon;
  iconClasses: string;
  hintClasses: string;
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
      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
          {String(value).padStart(2, "0")}
        </p>
        <p className={cn("pb-1 text-xs font-semibold", hintClasses)}>{hint}</p>
      </div>
    </motion.div>
  );
}

const QUICK_ACTIONS = [
  {
    Icon: Droplet,
    iconClasses: "bg-red-600 text-white",
    href: "/dashboard/donor/create-donation-request",
    title: "Create New Donation Request",
    text: "Submit a blood request with hospital and urgency details.",
  },
  {
    Icon: Files,
    iconClasses: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    href: "/dashboard/donor/my-donation-requests",
    title: "View My Donation Requests",
    text: "Filter, track, edit, or update your active requests.",
  },
  {
    Icon: UserRound,
    iconClasses: "bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300",
    href: "/dashboard/donor/profile",
    title: "Update My Profile",
    text: "Keep your blood group, district, and avatar up to date.",
  },
] as const;

export function DonorDashboardOverview() {
  const reduceMotion = useReducedMotion();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [requests, setRequests] = React.useState<BloodRequest[]>([]);
  const [counts, setCounts] = React.useState<RecentRequestsResponse["counts"]>({
    all: 0,
    pending: 0,
    inprogress: 0,
    done: 0,
    canceled: 0,
  });
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  const [deleteTarget, setDeleteTarget] = React.useState<BloodRequest | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  React.useEffect(() => {
    if (!user?.email) return;
    const controller = new AbortController();

    const params = new URLSearchParams({
      requesterEmail: user.email,
      status: "all",
      page: "1",
      limit: "3",
    });

    fetch(`${API_BASE_URL}/api/v1/donations/my-requests?${params}`, {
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
              : "Failed to load your donation requests.";
          throw new Error(message);
        }
        const data = (payload as { data?: RecentRequestsResponse }).data;
        if (!data) throw new Error("Failed to load your donation requests.");
        setRequests(data.requests ?? []);
        setCounts(
          data.counts ?? { all: 0, pending: 0, inprogress: 0, done: 0, canceled: 0 },
        );
      })
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(
          caught instanceof Error
            ? caught.message
            : "Failed to load your donation requests.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [user?.email, reloadNonce]);

  const handleDelete = async () => {
    if (!deleteTarget || !user || isDeleting) return;
    setIsDeleting(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/donations/${encodeURIComponent(deleteTarget._id)}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ requesterEmail: user.email }),
        },
      );
      const payload: unknown = await response.json().catch(() => null);
      const message =
        payload &&
        typeof payload === "object" &&
        "message" in payload &&
        typeof payload.message === "string"
          ? payload.message
          : undefined;

      if (!response.ok) {
        throw new Error(message ?? "Failed to delete donation request.");
      }

      toast.success(message ?? "Donation request deleted successfully");
      setDeleteTarget(null);
      setIsLoading(true);
      setError(null);
      setReloadNonce((nonce) => nonce + 1);
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Failed to delete donation request.",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  if (isPending || !user) {
    return (
      <div role="status" aria-label="Loading dashboard" className="space-y-5">
        <div className="h-36 animate-pulse rounded-3xl bg-muted" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-32 animate-pulse rounded-3xl bg-muted" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  const isBlocked = user.status === "blocked";
  const displayName = user.name?.trim() || "Donor";

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      className="space-y-6"
    >
      {/* Welcome header */}
      <motion.section
        variants={fadeUpVariants}
        className="relative overflow-hidden rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
      >
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
            isBlocked
              ? "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300"
              : "bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300",
          )}
        >
          {isBlocked ? (
            <Ban aria-hidden="true" className="size-3.5" />
          ) : (
            <Heart aria-hidden="true" className="size-3.5" />
          )}
          {isBlocked ? "Blocked Donor Account" : "Active Donor Account"}
        </span>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              Welcome back, {displayName}!
            </h1>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
              Your generosity can save lives. Thank you for being a part of
              our blood donation community.
            </p>
          </div>
          <Link
            href="/dashboard/donor/create-donation-request"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "h-11 shrink-0 rounded-xl bg-red-600 px-5 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500",
            )}
          >
            <Plus aria-hidden="true" />
            Create Donation Request
          </Link>
        </div>
      </motion.section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Total Donation Requests"
          value={counts.all}
          hint="All time"
          Icon={Droplet}
          iconClasses="bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400"
          hintClasses="text-red-600 dark:text-red-400"
        />
        <StatCard
          label="Pending Requests"
          value={counts.pending}
          hint="Awaiting donor"
          Icon={Clock3}
          iconClasses="bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
          hintClasses="text-amber-600 dark:text-amber-400"
        />
        <StatCard
          label="In Progress Donations"
          value={counts.inprogress}
          hint="Matched"
          Icon={Activity}
          iconClasses="bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
          hintClasses="text-indigo-600 dark:text-indigo-400"
        />
        <StatCard
          label="Completed Donations"
          value={counts.done}
          hint="Fulfilled"
          Icon={CheckCircle2}
          iconClasses="bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300"
          hintClasses="text-teal-600 dark:text-teal-400"
        />
      </div>

      {/* Recent requests */}
      <motion.section
        variants={fadeUpVariants}
        aria-label="Recent donation requests"
        className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Recent Donation Requests
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Your latest 3 blood donation requests and their current status.
            </p>
          </div>
          <Link
            href="/dashboard/donor/my-donation-requests"
            className="text-sm font-semibold text-red-700 underline-offset-4 transition-colors hover:underline dark:text-red-400"
          >
            View All Requests →
          </Link>
        </div>

        {error ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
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
          </div>
        ) : isLoading ? (
          <div className="space-y-3 px-5 py-6 sm:px-6" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <div key={index} className="h-16 animate-pulse rounded-2xl bg-muted" />
            ))}
          </div>
        ) : requests.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-muted">
              <Droplet aria-hidden="true" className="size-7 text-muted-foreground" />
            </span>
            <p className="text-base font-semibold text-foreground">
              No donation requests yet
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              You haven’t made any donation requests recently. Create your
              first request to start helping patients in need.
            </p>
            <Link
              href="/dashboard/donor/create-donation-request"
              className={cn(
                buttonVariants({ size: "lg" }),
                "mt-1 h-11 rounded-xl bg-red-600 px-5 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500",
              )}
            >
              <Plus aria-hidden="true" />
              Create Donation Request
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800/60">
                    {[
                      "Recipient Name",
                      "Blood Group",
                      "Location",
                      "Donation Date",
                      "Donation Time",
                      "Status",
                      "Action",
                    ].map((heading) => (
                      <th
                        key={heading}
                        scope="col"
                        className="px-4 py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase first:pl-6 last:pr-6 last:text-right"
                      >
                        {heading}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {requests.map((request, index) => {
                    const badge = STATUS_BADGES[request.status];
                    const isModifiable =
                      request.status === "pending" ||
                      request.status === "inprogress";
                    return (
                      <motion.tr
                        key={request._id}
                        initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.3,
                          delay: reduceMotion ? 0 : index * 0.06,
                          ease: "easeOut",
                        }}
                        className="transition-colors hover:bg-muted/40"
                      >
                        <td className="px-4 py-4 pl-6">
                          <span className="block max-w-44 text-sm leading-snug font-semibold text-foreground">
                            {request.recipientName}
                          </span>
                          <span className="block max-w-44 truncate text-xs text-muted-foreground">
                            {request.hospitalName}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="inline-flex min-w-9 items-center justify-center rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-700 dark:bg-red-950 dark:text-red-300">
                            {request.bloodGroup}
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <span className="block max-w-36 text-sm leading-snug text-muted-foreground">
                            {request.recipientDistrict},{" "}
                            {request.recipientUpazila}
                          </span>
                        </td>
                        <td className="px-4 py-4 text-sm whitespace-nowrap text-foreground">
                          {formatDate(request.donationDate)}
                        </td>
                        <td className="px-4 py-4 text-sm whitespace-nowrap text-foreground tabular-nums">
                          {formatTime(request.donationTime)}
                        </td>
                        <td className="px-4 py-4">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap",
                              badge.classes,
                            )}
                          >
                            <badge.Icon aria-hidden="true" className="size-3.5" />
                            {badge.label}
                          </span>
                        </td>
                        <td className="px-4 py-4 pr-6">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/donations/${request._id}`}
                              aria-label={`View details for ${request.recipientName}`}
                              className={cn(
                                buttonVariants({ variant: "outline", size: "sm" }),
                                "h-8 rounded-lg px-3",
                              )}
                            >
                              <Eye aria-hidden="true" className="size-3.5" />
                              View
                            </Link>
                            {isModifiable && (
                              <>
                                {/* Edit flow is intentionally not implemented yet. */}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  title="Edit coming soon"
                                  aria-label={`Edit request for ${request.recipientName} (coming soon)`}
                                  className="h-8 rounded-lg px-3"
                                >
                                  <Pencil aria-hidden="true" className="size-3.5" />
                                  Edit
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setDeleteTarget(request)}
                                  aria-label={`Delete request for ${request.recipientName}`}
                                  className="h-8 rounded-lg border-red-200 px-3 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
                                >
                                  <Trash2 aria-hidden="true" className="size-3.5" />
                                  Delete
                                </Button>
                              </>
                            )}
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-border px-5 py-3.5 text-xs text-muted-foreground sm:px-6">
              <span className="font-medium">Statuses:</span>
              {(
                [
                  { status: "pending" as const, dot: "bg-amber-500" },
                  { status: "inprogress" as const, dot: "bg-indigo-500" },
                  { status: "done" as const, dot: "bg-teal-500" },
                  { status: "canceled" as const, dot: "bg-red-500" },
                ]
              ).map(({ status, dot }) => (
                <span key={status} className="inline-flex items-center gap-1.5">
                  <span aria-hidden="true" className={cn("size-2 rounded-full", dot)} />
                  {STATUS_BADGES[status].label}
                </span>
              ))}
            </div>
          </>
        )}
      </motion.section>

      {/* Quick actions */}
      <motion.section variants={fadeUpVariants} aria-label="Quick actions">
        <h2 className="text-lg font-semibold tracking-tight text-foreground">
          Quick Actions
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_ACTIONS.map((action) => (
            <Link
              key={action.href}
              href={action.href}
              className="group flex items-start gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span
                className={cn(
                  "flex size-12 shrink-0 items-center justify-center rounded-full transition-transform group-hover:scale-105",
                  action.iconClasses,
                )}
              >
                <action.Icon aria-hidden="true" className="size-5.5" />
              </span>
              <span className="min-w-0">
                <span className="block font-semibold text-foreground">
                  {action.title}
                </span>
                <span className="mt-1 block text-sm leading-relaxed text-muted-foreground">
                  {action.text}
                </span>
              </span>
            </Link>
          ))}
        </div>
      </motion.section>

      {/* Delete confirmation */}
      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete donation request?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently deletes the request for{" "}
              {deleteTarget?.recipientName} at {deleteTarget?.hospitalName}.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeleteTarget(null)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isDeleting}
              aria-busy={isDeleting}
              onClick={handleDelete}
              className="rounded-xl bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
            >
              {isDeleting ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <Trash2 aria-hidden="true" />
              )}
              {isDeleting ? "Deleting…" : "Delete Request"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}
