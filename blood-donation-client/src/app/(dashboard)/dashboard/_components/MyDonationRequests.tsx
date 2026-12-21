"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  Droplet,
  Inbox,
  Plus,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import {
  type BloodRequest,
  type BloodRequestStatus,
} from "../../../../../types/blood-request";
import { useSession } from "@/lib/auth-client";
import { buttonVariants } from "@/components/ui/button";
import { DonationRequestActions } from "@/app/(dashboard)/dashboard/_components/DonationRequestActions";
import { DeleteDonationRequestDialog } from "@/app/(dashboard)/dashboard/_components/DeleteDonationRequestDialog";
import { EditDonationRequestDialog } from "@/app/(dashboard)/dashboard/_components/EditDonationRequestDialog";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

type StatusFilter = BloodRequestStatus | "all";
type StatusCounts = Record<BloodRequestStatus, number> & { all: number };

interface MyRequestsResponse {
  requests: BloodRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  counts: StatusCounts;
}

const STATUS_TABS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All Requests" },
  { value: "pending", label: "Pending" },
  { value: "inprogress", label: "In Progress" },
  { value: "done", label: "Done" },
  { value: "canceled", label: "Canceled" },
];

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

function formatTime(time: string) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) return time;
  const hour24 = Number(match[1]);
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${String(hour12).padStart(2, "0")}:${match[2]} ${suffix}`;
}

function buildPageNumbers(page: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }
  if (page <= 4) return [1, 2, 3, 4, 5, "ellipsis", totalPages];
  if (page >= totalPages - 3) {
    return [1, "ellipsis", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, "ellipsis", page - 1, page, page + 1, "ellipsis", totalPages];
}

export function MyDonationRequests() {
  const reduceMotion = useReducedMotion();
  const { data: session, isPending: isSessionPending } = useSession();
  const requesterEmail = session?.user?.email;

  const [activeStatus, setActiveStatus] = React.useState<StatusFilter>("all");
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(5);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [editTarget, setEditTarget] = React.useState<BloodRequest | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BloodRequest | null>(null);

  const [requests, setRequests] = React.useState<BloodRequest[]>([]);
  const [counts, setCounts] = React.useState<StatusCounts>({
    all: 0,
    pending: 0,
    inprogress: 0,
    done: 0,
    canceled: 0,
  });
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!requesterEmail) return;

    const controller = new AbortController();

    const params = new URLSearchParams({
      requesterEmail,
      status: activeStatus,
      page: String(page),
      limit: String(perPage),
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
              : "Failed to load donation requests.";
          throw new Error(message);
        }
        const data = (
          payload as { data?: MyRequestsResponse }
        ).data;
        if (!data) throw new Error("Failed to load donation requests.");
        setRequests(data.requests ?? []);
        setCounts(
          data.counts ?? { all: 0, pending: 0, inprogress: 0, done: 0, canceled: 0 },
        );
        setTotal(data.total ?? 0);
        setTotalPages(Math.max(1, data.totalPages ?? 1));
      })
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(
          caught instanceof Error
            ? caught.message
            : "Failed to load donation requests.",
        );
        setRequests([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [requesterEmail, activeStatus, page, perPage, reloadNonce]);

  const refetchList = () => {
    setIsLoading(true);
    setError(null);
    setReloadNonce((nonce) => nonce + 1);
  };

  const listState = isLoading ? "loading" : total === 0 ? "empty" : "live";
  const showingFrom = total === 0 ? 0 : (page - 1) * perPage + 1;
  const showingTo = Math.min(page * perPage, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  if (isSessionPending || !requesterEmail) {
    return (
      <div role="status" aria-label="Loading donation requests" className="space-y-5">
        <div className="h-28 animate-pulse rounded-3xl bg-muted" />
        <div className="h-96 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      className="space-y-5"
    >
      {/* Header */}
      <motion.section
        variants={fadeUpVariants}
        className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
      >
        <div className="flex items-center gap-3.5">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-50 dark:bg-red-950">
            <Droplet
              aria-hidden="true"
              className="size-5 text-red-600 dark:text-red-400"
            />
          </span>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              My Donation Requests
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Track and manage all the blood donation requests you have
              created.
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/donor/create-donation-request"
          className={cn(
            buttonVariants({ variant: "default", size: "lg" }),
            "h-11 rounded-xl px-5",
          )}
        >
          <Plus aria-hidden="true" />
          Create New Request
        </Link>
      </motion.section>

      <motion.section
        variants={fadeUpVariants}
        className="rounded-3xl border border-border bg-card shadow-sm"
      >
        {/* Status tabs + live state */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-5">
          <div
            role="tablist"
            aria-label="Filter by status"
            className="flex gap-2 overflow-x-auto pb-1"
          >
            {STATUS_TABS.map((tab) => {
              const isActive = activeStatus === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setIsLoading(true);
                    setError(null);
                    setActiveStatus(tab.value);
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                    isActive
                      ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
                      : "border-border bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {tab.label}
                  <span
                    className={cn(
                      "rounded-md px-1.5 py-0.5 text-[11px] leading-none font-semibold tabular-nums",
                      isActive
                        ? "bg-white/20 text-inherit dark:bg-slate-900/15"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {counts[tab.value]}
                  </span>
                </button>
              );
            })}
          </div>

          <div
            aria-live="polite"
            className="hidden items-center rounded-full border border-border bg-muted/50 p-1 text-xs font-medium md:inline-flex"
          >
            {(
              [
                { value: "live", label: "Live List" },
                { value: "loading", label: "Loading" },
                { value: "empty", label: "Empty" },
              ] as const
            ).map((segment) => (
              <span
                key={segment.value}
                className={cn(
                  "rounded-full px-2.5 py-1",
                  listState === segment.value
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "text-muted-foreground",
                )}
              >
                {segment.label}
              </span>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[960px] border-collapse text-left">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/60">
                {[
                  "Recipient Name",
                  "Recipient Location",
                  "Donation Date",
                  "Donation Time",
                  "Blood Group",
                  "Status",
                  "Donor Information",
                  "Action",
                ].map((heading) => (
                  <th
                    key={heading}
                    scope="col"
                    className="px-4 py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase first:pl-5 last:pr-5 last:text-right"
                  >
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: perPage }).map((_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`} aria-hidden="true">
                    {Array.from({ length: 8 }).map((__, cellIndex) => (
                      <td key={cellIndex} className="px-4 py-4 first:pl-5 last:pr-5">
                        <div className="h-4 animate-pulse rounded bg-muted" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan={8} className="px-5 py-14">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <CircleAlert
                        aria-hidden="true"
                        className="size-10 text-red-500"
                      />
                      <p role="alert" className="text-sm font-medium text-foreground">
                        {error}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setIsLoading(true);
                          setError(null);
                          setReloadNonce((nonce) => nonce + 1);
                        }}
                        className={cn(
                          buttonVariants({ variant: "outline", size: "sm" }),
                          "rounded-lg",
                        )}
                      >
                        Retry
                      </button>
                    </div>
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-14">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <span className="flex size-14 items-center justify-center rounded-full bg-muted">
                        <Inbox
                          aria-hidden="true"
                          className="size-7 text-muted-foreground"
                        />
                      </span>
                      <p className="text-base font-semibold text-foreground">
                        No donation requests found
                      </p>
                      <p className="max-w-sm text-sm text-muted-foreground">
                        {activeStatus === "all"
                          ? "You have not created any donation requests yet. Create your first request to track it here."
                          : "No requests in this status yet."}
                      </p>
                      <Link
                        href="/dashboard/donor/create-donation-request"
                        className={cn(
                          buttonVariants({ size: "lg" }),
                          "mt-1 h-10 rounded-xl px-5",
                        )}
                      >
                        <Plus aria-hidden="true" />
                        Create New Request
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                requests.map((request, index) => {
                  const badge = STATUS_BADGES[request.status];
                  return (
                    <motion.tr
                      key={request._id}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, y: 8 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: reduceMotion ? 0 : index * 0.05,
                        ease: "easeOut",
                      }}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="px-4 py-4 pl-5">
                        <span className="block max-w-40 text-sm leading-snug font-semibold text-foreground">
                          {request.recipientName}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="block max-w-36 text-sm leading-snug text-muted-foreground">
                          {request.recipientDistrict},{" "}
                          {request.recipientUpazila}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm whitespace-nowrap text-foreground tabular-nums">
                        {request.donationDate}
                      </td>
                      <td className="px-4 py-4 text-sm whitespace-nowrap text-foreground tabular-nums">
                        {formatTime(request.donationTime)}
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-flex min-w-9 items-center justify-center rounded-md bg-red-50 px-2 py-1 text-xs font-bold text-red-700 dark:bg-red-950 dark:text-red-300">
                          {request.bloodGroup}
                        </span>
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
                      <td className="px-4 py-4 pr-5">
                        {request.assignedDonorName ? (
                          <>
                            <span className="block text-sm font-medium text-foreground">
                              {request.assignedDonorName}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {request.assignedDonorEmail}
                            </span>
                          </>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            Not assigned
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-4 pr-5">
                        <DonationRequestActions
                          request={request}
                          onEdit={setEditTarget}
                          onDelete={setDeleteTarget}
                        />
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span aria-live="polite">
              Showing{" "}
              <span className="font-medium text-foreground tabular-nums">
                {showingFrom}–{showingTo}
              </span>{" "}
              of{" "}
              <span className="font-medium text-foreground tabular-nums">
                {total}
              </span>
            </span>
            <label className="flex items-center gap-2">
              Per page
              <span className="relative inline-flex">
                <select
                  value={perPage}
                  onChange={(event) => {
                    setIsLoading(true);
                    setError(null);
                    setPerPage(Number(event.target.value));
                    setPage(1);
                  }}
                  aria-label="Requests per page"
                  className="h-8 appearance-none rounded-lg border border-input bg-background pr-7 pl-2.5 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {[5, 10, 20].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-2 size-3.5 -translate-y-1/2 text-muted-foreground"
                />
              </span>
            </label>
          </div>

          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  text="Prev"
                  href="#"
                  aria-disabled={page <= 1}
                  onClick={(event) => {
                    event.preventDefault();
                    if (page > 1) {
                      setIsLoading(true);
                      setError(null);
                      setPage((current) => current - 1);
                    }
                  }}
                  className={cn(
                    page <= 1 && "pointer-events-none opacity-40",
                  )}
                />
              </PaginationItem>

              {pageNumbers.map((entry, index) =>
                entry === "ellipsis" ? (
                  <PaginationItem key={`ellipsis-${index}`}>
                    <PaginationEllipsis />
                  </PaginationItem>
                ) : (
                  <PaginationItem key={entry}>
                    <PaginationLink
                      href="#"
                      isActive={entry === page}
                      aria-label={`Page ${entry}`}
                      onClick={(event) => {
                        event.preventDefault();
                        setIsLoading(true);
                        setError(null);
                        setPage(entry);
                      }}
                      className={cn(
                        entry === page &&
                          "border-slate-900 bg-slate-900 text-white hover:bg-slate-800 hover:text-white dark:border-white dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200",
                      )}
                    >
                      {entry}
                    </PaginationLink>
                  </PaginationItem>
                ),
              )}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  aria-disabled={page >= totalPages}
                  onClick={(event) => {
                    event.preventDefault();
                    if (page < totalPages) {
                      setIsLoading(true);
                      setError(null);
                      setPage((current) => current + 1);
                    }
                  }}
                  className={cn(
                    page >= totalPages && "pointer-events-none opacity-40",
                  )}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>

        {isLoading && (
          <p className="sr-only" role="status">
            Loading donation requests…
          </p>
        )}
      </motion.section>

      <EditDonationRequestDialog
        key={editTarget?._id ?? "none"}
        request={editTarget}
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        requesterEmail={requesterEmail}
        onSaved={refetchList}
      />
      <DeleteDonationRequestDialog
        request={deleteTarget}
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        requesterEmail={requesterEmail}
        onDeleted={refetchList}
      />
    </motion.div>
  );
}
