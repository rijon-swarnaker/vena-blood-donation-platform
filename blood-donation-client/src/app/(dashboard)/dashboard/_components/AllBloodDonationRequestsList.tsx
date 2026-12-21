"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { toast } from "sonner";
import {
  Activity,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  Eye,
  Inbox,
  Loader2,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import {
  BLOOD_REQUEST_STATUS,
  type BloodRequest,
  type BloodRequestStatus,
} from "../../../../../types/blood-request";
import { useSession } from "@/lib/auth-client";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { buildPageNumbers } from "@/lib/pagination";
import { DeleteDonationRequestDialog } from "@/app/(dashboard)/dashboard/_components/DeleteDonationRequestDialog";
import { EditDonationRequestDialog } from "@/app/(dashboard)/dashboard/_components/EditDonationRequestDialog";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

type StatusFilter = BloodRequestStatus | "all";

interface AllRequestsResponse {
  requests: BloodRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

const STATUS_FILTERS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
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

export function AllBloodDonationRequestsList({
  variant = "volunteer",
}: {
  variant?: "volunteer" | "admin";
}) {
  const isAdmin = variant === "admin";
  const reduceMotion = useReducedMotion();
  const { data: session, isPending: isSessionPending } = useSession();
  const currentUser = session?.user;

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [activeStatus, setActiveStatus] = React.useState<StatusFilter>("all");
  const [page, setPage] = React.useState(1);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  const [requests, setRequests] = React.useState<BloodRequest[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);
  const [editTarget, setEditTarget] = React.useState<BloodRequest | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BloodRequest | null>(null);

  const limit = isAdmin ? 4 : 5;

  // Debounce the search box (400ms) so each keystroke doesn't hit the API.
  React.useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput), 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      status: activeStatus,
      page: String(page),
      limit: String(limit),
    });
    if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());

    fetch(`${API_BASE_URL}/api/v1/donations/all-requests?${params}`, {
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
        const data = (payload as { data?: AllRequestsResponse }).data;
        if (!data) throw new Error("Failed to load donation requests.");
        setRequests(data.requests ?? []);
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
  }, [activeStatus, debouncedSearch, page, reloadNonce, limit]);

  const refetchList = () => {
    setIsLoading(true);
    setError(null);
    setReloadNonce((nonce) => nonce + 1);
  };

  const handleStatusChange = async (
    request: BloodRequest,
    nextStatus: BloodRequestStatus,
  ) => {
    if (!currentUser || updatingId || nextStatus === request.status) return;
    setUpdatingId(request._id);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/donations/${encodeURIComponent(request._id)}/status`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            updaterEmail: currentUser.email,
            status: nextStatus,
          }),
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
        throw new Error(message ?? "Failed to update status.");
      }

      toast.success(message ?? "Status updated successfully");
      // Update the row in place without a full reload flash.
      setRequests((current) =>
        current.map((item) =>
          item._id === request._id ? { ...item, status: nextStatus } : item,
        ),
      );
      if (activeStatus !== "all" && activeStatus !== nextStatus) {
        refetchList();
      }
    } catch (caught) {
      toast.error(
        caught instanceof Error ? caught.message : "Failed to update status.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  const showingFrom = total === 0 ? 0 : (page - 1) * limit + 1;
  const showingTo = Math.min(page * limit, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  if (isSessionPending || !currentUser) {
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
      className="rounded-[2rem] border-2 border-dashed border-indigo-200 bg-card/60 p-4 shadow-sm sm:p-6 dark:border-indigo-900"
    >
      {/* Header */}
      <motion.div
        variants={fadeUpVariants}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            All Blood Donation Requests
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-muted-foreground">
            {isAdmin
              ? "Review and manage blood donation requests submitted by all users across the platform."
              : "Browse all blood donation requests and update donation statuses as they progress."}
          </p>
        </div>
        {isAdmin ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 tabular-nums dark:bg-red-950 dark:text-red-300">
            {isLoading ? "…" : total.toLocaleString("en-US")} Requests
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <ShieldCheck aria-hidden="true" className="size-3.5" />
            Status Update Access Only
          </span>
        )}
      </motion.div>

      {/* Search + status filter */}
      <motion.div
        variants={fadeUpVariants}
        className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="relative w-full max-w-md">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            value={searchInput}
            onChange={(event) => {
              setSearchInput(event.target.value);
              setIsLoading(true);
              setError(null);
              setPage(1);
            }}
            placeholder="Search patient, location, or blood group..."
            aria-label="Search patient, location, or blood group"
            className="h-11 rounded-xl bg-card pl-10"
          />
        </div>

        <div
          role="tablist"
          aria-label="Filter by status"
          className="flex gap-2 overflow-x-auto pb-1 lg:pb-0"
        >
          {STATUS_FILTERS.map((tab) => {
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
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
                  isActive
                    ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
                    : "border-border bg-card text-muted-foreground hover:text-foreground",
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </motion.div>

      {/* Table */}
      <motion.section
        variants={fadeUpVariants}
        aria-label="All donation requests"
        className="mt-5 overflow-hidden rounded-2xl border border-border bg-card"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/60">
                {[
                  "Recipient",
                  "Location",
                  "Date & Time",
                  "Blood Group",
                  "Status",
                  isAdmin ? "Actions" : "Update Status",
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
                Array.from({ length: limit }).map((_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`} aria-hidden="true">
                    {Array.from({ length: 6 }).map((__, cellIndex) => (
                      <td key={cellIndex} className="px-4 py-4 first:pl-5 last:pr-5">
                        <div className="h-4 animate-pulse rounded bg-muted" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <CircleAlert aria-hidden="true" className="size-10 text-red-500" />
                      <p role="alert" className="text-sm font-medium text-foreground">
                        {error}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={refetchList}
                        className="rounded-lg"
                      >
                        Retry
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-14">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <span className="flex size-14 items-center justify-center rounded-full bg-muted">
                        <Inbox aria-hidden="true" className="size-7 text-muted-foreground" />
                      </span>
                      <p className="text-base font-semibold text-foreground">
                        No donation requests found
                      </p>
                      <p className="max-w-sm text-sm text-muted-foreground">
                        {debouncedSearch.trim() || activeStatus !== "all"
                          ? "Try a different search term or status filter."
                          : "There are no donation requests to show yet."}
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                requests.map((request, index) => {
                  const badge = STATUS_BADGES[request.status];
                  const isUpdating = updatingId === request._id;
                  return (
                    <motion.tr
                      key={request._id}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: reduceMotion ? 0 : index * 0.05,
                        ease: "easeOut",
                      }}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="px-4 py-4 pl-5">
                        <span className="block max-w-44 text-sm leading-snug font-semibold text-foreground">
                          {request.recipientName}
                        </span>
                        <span className="block max-w-44 truncate text-xs text-muted-foreground">
                          {isAdmin
                            ? `By ${request.requesterName}`
                            : request.hospitalName}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span className="block max-w-36 text-sm leading-snug text-muted-foreground">
                          {request.recipientUpazila},{" "}
                          {request.recipientDistrict}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-sm whitespace-nowrap text-foreground">
                        <span className="block">{formatDate(request.donationDate)}</span>
                        <span className="block text-muted-foreground tabular-nums">
                          · {formatTime(request.donationTime)}
                        </span>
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
                        {isAdmin ? (
                          <div className="flex flex-wrap items-center justify-end gap-1.5">
                            {request.status === "inprogress" && (
                              <>
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    void handleStatusChange(request, "done")
                                  }
                                  aria-label={`Mark request for ${request.recipientName} as done`}
                                  className="h-8 rounded-full bg-teal-600 px-3.5 text-white hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500"
                                >
                                  {isUpdating ? (
                                    <Loader2 aria-hidden="true" className="animate-spin" />
                                  ) : (
                                    <Check aria-hidden="true" />
                                  )}
                                  Done
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isUpdating}
                                  onClick={() =>
                                    void handleStatusChange(request, "canceled")
                                  }
                                  aria-label={`Cancel request for ${request.recipientName}`}
                                  className="h-8 rounded-full border-red-200 px-3.5 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
                                >
                                  <XCircle aria-hidden="true" className="size-3.5" />
                                  Cancel
                                </Button>
                              </>
                            )}
                            <Link
                              href={`/donations/${request._id}`}
                              aria-label={`View details for ${request.recipientName}`}
                              className={cn(
                                buttonVariants({ variant: "outline", size: "sm" }),
                                "h-8 rounded-full px-3.5",
                              )}
                            >
                              <Eye aria-hidden="true" className="size-3.5" />
                              View
                            </Link>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setEditTarget(request)}
                              aria-label={`Edit request for ${request.recipientName}`}
                              className="h-8 rounded-full px-3.5"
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
                              className="h-8 rounded-full border-red-200 px-3.5 text-red-700 hover:bg-red-50 hover:text-red-800 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950"
                            >
                              <Trash2 aria-hidden="true" className="size-3.5" />
                              Delete
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/donations/${request._id}`}
                              aria-label={`View details for ${request.recipientName}`}
                              className={cn(
                                buttonVariants({ variant: "outline", size: "sm" }),
                                "h-8 rounded-full px-3.5",
                              )}
                            >
                              <Eye aria-hidden="true" className="size-3.5" />
                              View
                            </Link>

                            <DropdownMenu>
                              <DropdownMenuTrigger
                                disabled={isUpdating}
                                aria-label={`Update status for ${request.recipientName}`}
                                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-slate-900 px-3.5 text-sm font-medium text-white transition-colors outline-none hover:bg-slate-800 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
                              >
                                {isUpdating ? (
                                  <Loader2 aria-hidden="true" className="size-3.5 animate-spin" />
                                ) : null}
                                Update Status
                                <ChevronDown aria-hidden="true" className="size-3.5" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-44">
                                {BLOOD_REQUEST_STATUS.map((status) => {
                                  const statusBadge = STATUS_BADGES[status];
                                  const isCurrent = status === request.status;
                                  return (
                                    <DropdownMenuItem
                                      key={status}
                                      disabled={isCurrent || isUpdating}
                                      onClick={() =>
                                        void handleStatusChange(request, status)
                                      }
                                      className="cursor-pointer"
                                    >
                                      <statusBadge.Icon
                                        aria-hidden="true"
                                        className="size-4"
                                      />
                                      {statusBadge.label}
                                      {isCurrent && (
                                        <Check
                                          aria-hidden="true"
                                          className="ml-auto size-4"
                                        />
                                      )}
                                    </DropdownMenuItem>
                                  );
                                })}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                        )}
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
          <p aria-live="polite" className="text-sm text-muted-foreground">
            Showing{" "}
            <span className="font-medium text-foreground tabular-nums">
              {showingFrom}–{showingTo}
            </span>{" "}
            of{" "}
            <span className="font-medium text-foreground tabular-nums">
              {total}
            </span>{" "}
            requests
          </p>

          <Pagination className="mx-0 w-auto justify-end">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  text="Previous"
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
                  className={cn(page <= 1 && "pointer-events-none opacity-40")}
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
      </motion.section>

      <EditDonationRequestDialog
        key={editTarget?._id ?? "none"}
        request={editTarget}
        open={editTarget !== null}
        onOpenChange={(open) => {
          if (!open) setEditTarget(null);
        }}
        requesterEmail={currentUser.email}
        onSaved={refetchList}
      />
      <DeleteDonationRequestDialog
        request={deleteTarget}
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        requesterEmail={currentUser.email}
        onDeleted={refetchList}
      />
    </motion.div>
  );
}
