"use client";

import * as React from "react";
import {
  animate,
  motion,
  useInView,
  useReducedMotion,
  type Variants,
} from "motion/react";
import {
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  Clock3,
  Eye,
  HandCoins,
  Inbox,
  Plus,
  Sparkles,
  XCircle,
  type LucideIcon,
} from "lucide-react";

import type { Contribution } from "../../../../../types/fund";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { getInitials } from "@/components/shared/UserMenu";
import { buildPageNumbers } from "@/lib/pagination";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

interface FundContributionsResponse {
  contributions: Contribution[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  totalRaised: number;
}

const STATUS_BADGES: Record<
  string,
  { label: string; Icon: LucideIcon; classes: string }
> = {
  succeeded: {
    label: "Paid",
    Icon: CheckCircle2,
    classes: "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300",
  },
  pending: {
    label: "Pending",
    Icon: Clock3,
    classes: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
  },
  failed: {
    label: "Failed",
    Icon: XCircle,
    classes: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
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

function formatAmount(amount: number) {
  return `৳${new Intl.NumberFormat("en-US").format(amount)}`;
}

function CountUp({
  value,
  reduceMotion,
}: {
  value: number | null;
  reduceMotion: boolean | null;
}) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [display, setDisplay] = React.useState(0);

  React.useEffect(() => {
    if (value === null || !inView || reduceMotion) return;
    const controls = animate(0, value, {
      duration: 1.1,
      ease: "easeOut",
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    });
    return () => controls.stop();
  }, [inView, value, reduceMotion]);

  const shownValue = value === null ? null : reduceMotion ? value : display;

  return (
    <span ref={ref} className="tabular-nums">
      {shownValue === null
        ? "—"
        : `৳${new Intl.NumberFormat("en-US").format(shownValue)}`}
    </span>
  );
}

export function DonorFundingList() {
  const reduceMotion = useReducedMotion();

  const [contributions, setContributions] = React.useState<Contribution[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [totalRaised, setTotalRaised] = React.useState<number | null>(null);
  const [page, setPage] = React.useState(1);
  const [perPage, setPerPage] = React.useState(5);
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [previewEmpty, setPreviewEmpty] = React.useState(false);

  React.useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(perPage),
    });

    fetch(`${API_BASE_URL}/api/v1/funds/contributions?${params}`, {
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
              : "Failed to load contributions.";
          throw new Error(message);
        }
        const data = (payload as { data?: FundContributionsResponse }).data;
        if (!data) throw new Error("Failed to load contributions.");
        setContributions(data.contributions ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(Math.max(1, data.totalPages ?? 1));
        setTotalRaised(data.totalRaised ?? 0);
      })
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setError(
          caught instanceof Error ? caught.message : "Failed to load contributions.",
        );
        setContributions([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
  }, [page, perPage, reloadNonce]);

  const refetchList = () => {
    setIsLoading(true);
    setError(null);
    setReloadNonce((nonce) => nonce + 1);
  };

  const showEmpty = previewEmpty || (!isLoading && !error && total === 0);
  const showingFrom = total === 0 ? 0 : (page - 1) * perPage + 1;
  const showingTo = Math.min(page * perPage, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      className="space-y-6"
    >
      {/* Header */}
      <motion.div
        variants={fadeUpVariants}
        className="flex flex-wrap items-start justify-between gap-4"
      >
        <div>
          <p className="text-xs font-bold tracking-[0.2em] text-muted-foreground uppercase">
            Small gifts, big impact
          </p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
            Community funding
          </h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Every contribution helps keep lifesaving work moving.
          </p>
        </div>
        {/* Online giving flow is intentionally not implemented yet. */}
        <Button
          type="button"
          title="Online giving coming soon"
          className="h-11 rounded-full bg-[#081A30] px-5 text-white hover:bg-[#B80C30] dark:bg-[#B80C30] dark:hover:bg-red-500"
        >
          <Plus aria-hidden="true" />
          Give a fund
        </Button>
      </motion.div>

      {/* Total raised banner */}
      <motion.section
        variants={fadeUpVariants}
        aria-label="Total community contributions"
        className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#B80C30] via-[#B80C30] to-rose-700 p-6 text-white shadow-lg shadow-red-900/20 sm:p-8"
      >
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-[12%] size-56 rounded-full bg-white/10 blur-3xl"
          animate={reduceMotion ? undefined : { opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-white/15 text-2xl font-bold ring-1 ring-white/25">
              ৳
            </span>
            <div>
              <p className="text-xs font-medium tracking-wide text-red-100 uppercase">
                Total community contributions
              </p>
              <p className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">
                <CountUp value={totalRaised} reduceMotion={reduceMotion} />
              </p>
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-sm text-red-100">
            Raised by people like you
            <Sparkles aria-hidden="true" className="size-4" />
          </p>
        </div>
      </motion.section>

      {/* Contributions table */}
      <motion.section
        variants={fadeUpVariants}
        aria-label="Recent contributions"
        className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
      >
        <div className="flex flex-wrap items-end justify-between gap-3 px-5 pt-5 sm:px-6">
          <div>
            <p className="text-[11px] font-bold tracking-[0.18em] text-muted-foreground uppercase">
              Community generosity
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight text-foreground">
              Recent contributions
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span aria-live="polite" className="text-sm text-muted-foreground tabular-nums">
              {isLoading ? "…" : `${total} contributions`}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setPreviewEmpty((current) => !current)}
              aria-pressed={previewEmpty}
              className="h-8 rounded-full px-3.5"
            >
              <Eye aria-hidden="true" className="size-3.5" />
              {previewEmpty ? "Show Contributions" : "Preview Empty State"}
            </Button>
          </div>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[680px] border-collapse text-left">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/60">
                {["Contributor", "Amount", "Date", "Transaction ID", "Status"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="px-4 py-3 text-[11px] font-semibold tracking-wider text-muted-foreground uppercase first:pl-6 last:pr-6 last:text-right"
                    >
                      {heading}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                Array.from({ length: perPage }).map((_, rowIndex) => (
                  <tr key={`skeleton-${rowIndex}`} aria-hidden="true">
                    {Array.from({ length: 5 }).map((__, cellIndex) => (
                      <td key={cellIndex} className="px-4 py-4 first:pl-6 last:pr-6">
                        <div className="h-4 animate-pulse rounded bg-muted" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : error ? (
                <tr>
                  <td colSpan={5} className="px-6 py-14">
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
              ) : showEmpty ? (
                <tr>
                  <td colSpan={5} className="px-6 py-14">
                    <div className="flex flex-col items-center gap-3 text-center">
                      <span className="flex size-14 items-center justify-center rounded-full bg-muted">
                        <Inbox aria-hidden="true" className="size-7 text-muted-foreground" />
                      </span>
                      <p className="text-base font-semibold text-foreground">
                        No contributions yet
                      </p>
                      <p className="max-w-sm text-sm text-muted-foreground">
                        Be the first to support the community — every small
                        gift helps keep lifesaving work moving.
                      </p>
                      <Button
                        type="button"
                        title="Online giving coming soon"
                        className="mt-1 h-10 rounded-xl bg-red-600 px-5 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
                      >
                        <Plus aria-hidden="true" />
                        Give a fund
                      </Button>
                    </div>
                  </td>
                </tr>
              ) : (
                contributions.map((contribution, index) => {
                  const badge =
                    STATUS_BADGES[contribution.status] ?? STATUS_BADGES.pending;
                  const transactionId =
                    contribution.stripePaymentIntentId ??
                    contribution.stripeCheckoutSessionId ??
                    "—";
                  return (
                    <motion.tr
                      key={contribution._id}
                      initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: reduceMotion ? 0 : index * 0.05,
                        ease: "easeOut",
                      }}
                      className="transition-colors hover:bg-muted/40"
                    >
                      <td className="px-4 py-4 pl-6">
                        <div className="flex items-center gap-3">
                          <Avatar className="size-9 shrink-0">
                            <AvatarFallback className="bg-red-50 text-xs font-bold text-red-700 dark:bg-red-950 dark:text-red-300">
                              {getInitials({
                                name: contribution.contributorName,
                                email: contribution.contributorId,
                              })}
                            </AvatarFallback>
                          </Avatar>
                          <span className="max-w-44 truncate text-sm font-semibold text-foreground">
                            {contribution.contributorName}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-sm font-semibold whitespace-nowrap text-foreground tabular-nums">
                        {formatAmount(contribution.amount)}
                      </td>
                      <td className="px-4 py-4 text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                        {contribution.createdAt.slice(0, 10)}
                      </td>
                      <td className="max-w-48 px-4 py-4">
                        <span
                          className="block truncate font-mono text-xs text-muted-foreground"
                          title={transactionId}
                        >
                          {transactionId}
                        </span>
                      </td>
                      <td className="px-4 py-4 pr-6 text-right">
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
                {showEmpty ? 0 : showingFrom}–{showEmpty ? 0 : showingTo}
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
                  aria-label="Contributions per page"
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

      <motion.p
        variants={fadeUpVariants}
        className="flex items-center justify-center gap-1.5 text-center text-xs text-muted-foreground"
      >
        <HandCoins aria-hidden="true" className="size-3.5" />
        Contributions are secured through Stripe checkout.
      </motion.p>
    </motion.div>
  );
}
