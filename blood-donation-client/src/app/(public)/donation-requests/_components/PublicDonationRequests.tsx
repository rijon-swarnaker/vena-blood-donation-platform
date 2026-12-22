"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Clock3,
  Droplet,
  Hospital,
  Inbox,
  MapPin,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

import {
  BLOOD_GROUPS,
  type BloodRequest,
} from "../../../../../types/blood-request";
import { DISTRICTS, getDistrictById, getUpazilasByDistrictId } from "@/lib/geo-data";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { SearchableSelect } from "@/components/shared/SearchableSelect";
import { buildPageNumbers } from "@/lib/pagination";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";
const PAGE_LIMIT = 6;

const BLOOD_GROUP_OPTIONS = BLOOD_GROUPS.map((group) => ({
  value: group,
  label: group,
}));
const DISTRICT_OPTIONS = DISTRICTS.map((district) => ({
  value: district.id,
  label: district.name,
}));

interface Filters {
  search: string;
  bloodGroup: string;
  districtId: string;
  upazila: string;
  date: string;
}

const EMPTY_FILTERS: Filters = {
  search: "",
  bloodGroup: "",
  districtId: "",
  upazila: "",
  date: "",
};

type PublicRequest = BloodRequest & { isToday: boolean };

interface PublicRequestsResponse {
  requests: PublicRequest[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  stats: {
    totalPending: number;
    totalToday: number;
    topBloodGroups: string[];
  };
}

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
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

function tomorrowString() {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().slice(0, 10);
}

function RequestCard({
  request,
  index,
  reduceMotion,
}: {
  request: PublicRequest;
  index: number;
  reduceMotion: boolean | null;
}) {
  const timingLabel = request.isToday
    ? "Needed Today"
    : request.donationDate === tomorrowString()
      ? "Tomorrow"
      : null;

  return (
    <motion.article
      initial={reduceMotion ? false : { opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: reduceMotion ? 0 : index * 0.06, ease: "easeOut" }}
      className="flex flex-col rounded-3xl border border-border bg-card p-4 shadow-sm transition-shadow hover:shadow-md sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-red-600 text-sm font-bold text-white shadow-sm sm:size-12 sm:text-base">
            {request.bloodGroup}
          </span>
          <div className="min-w-0">
            {timingLabel && (
              <p
                className={cn(
                  "flex items-center gap-1.5 text-xs font-semibold",
                  request.isToday
                    ? "text-red-600 dark:text-red-400"
                    : "text-muted-foreground",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "size-1.5 rounded-full",
                    request.isToday ? "animate-pulse bg-red-500" : "bg-muted-foreground",
                  )}
                />
                {timingLabel}
              </p>
            )}
            <h3 className="mt-0.5 text-lg font-bold tracking-tight break-words text-foreground">
              {request.recipientName}
            </h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-sm break-words text-muted-foreground">
              <Hospital aria-hidden="true" className="size-3.5 shrink-0" />
              {request.hospitalName}
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
          <Clock3 aria-hidden="true" className="size-3.5" />
          Pending
        </span>
      </div>

      <div className="mt-5 grid flex-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
        <div>
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <MapPin aria-hidden="true" className="size-3.5" />
            Location
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {request.recipientUpazila}, {request.recipientDistrict}
          </p>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
            {request.fullAddress}
          </p>
        </div>
        <div className="sm:text-right">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground sm:justify-end">
            <CalendarDays aria-hidden="true" className="size-3.5" />
            Required Date &amp; Time
          </p>
          <p className="mt-1 text-sm font-semibold text-foreground">
            {formatDate(request.donationDate)}
          </p>
          <p
            className={cn(
              "text-sm font-semibold tabular-nums",
              request.isToday
                ? "text-red-600 dark:text-red-400"
                : "text-muted-foreground",
            )}
          >
            {formatTime(request.donationTime)}
          </p>
        </div>
      </div>

      <div className="mt-5 flex justify-end">
        <Link
          href={`/donations/${request._id}`}
          aria-label={`View details for ${request.recipientName}`}
          className={cn(
            buttonVariants({
              variant: request.isToday ? "default" : "outline",
              size: "lg",
            }),
            "h-10 w-full justify-center rounded-xl px-4 sm:w-auto",
            request.isToday &&
              "bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200",
          )}
        >
          View Details
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </motion.article>
  );
}

export function PublicDonationRequests() {
  const reduceMotion = useReducedMotion();

  const [draftFilters, setDraftFilters] = React.useState<Filters>(EMPTY_FILTERS);
  const [appliedFilters, setAppliedFilters] = React.useState<Filters>(EMPTY_FILTERS);
  const [sort, setSort] = React.useState<"soonest" | "latest">("soonest");
  const [page, setPage] = React.useState(1);
  const [reloadNonce, setReloadNonce] = React.useState(0);

  const [requests, setRequests] = React.useState<PublicRequest[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [stats, setStats] = React.useState<PublicRequestsResponse["stats"]>({
    totalPending: 0,
    totalToday: 0,
    topBloodGroups: [],
  });
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const draftUpazilaOptions = React.useMemo(
    () =>
      getUpazilasByDistrictId(draftFilters.districtId).map((item) => ({
        value: item.name,
        label: item.name,
      })),
    [draftFilters.districtId],
  );

  React.useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({
      page: String(page),
      limit: String(PAGE_LIMIT),
      sort,
    });
    if (appliedFilters.search.trim()) params.set("search", appliedFilters.search.trim());
    if (appliedFilters.bloodGroup) params.set("bloodGroup", appliedFilters.bloodGroup);
    const districtName = getDistrictById(appliedFilters.districtId)?.name;
    if (districtName) params.set("district", districtName);
    if (appliedFilters.upazila) params.set("upazila", appliedFilters.upazila);
    if (appliedFilters.date) params.set("date", appliedFilters.date);

    fetch(`${API_BASE_URL}/api/v1/donations/public-requests?${params}`, {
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
        const data = (payload as { data?: PublicRequestsResponse }).data;
        if (!data) throw new Error("Failed to load donation requests.");
        setRequests(data.requests ?? []);
        setTotal(data.total ?? 0);
        setTotalPages(Math.max(1, data.totalPages ?? 1));
        if (data.stats) setStats(data.stats);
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
  }, [appliedFilters, sort, page, reloadNonce]);

  const beginReload = () => {
    setIsLoading(true);
    setError(null);
  };

  const applySearch = () => {
    beginReload();
    setAppliedFilters(draftFilters);
    setPage(1);
  };

  const clearFilters = () => {
    beginReload();
    setDraftFilters(EMPTY_FILTERS);
    setAppliedFilters(EMPTY_FILTERS);
    setPage(1);
  };

  const removeAppliedFilter = (key: keyof Filters) => {
    beginReload();
    setDraftFilters((current) => ({ ...current, [key]: "" }));
    setAppliedFilters((current) => ({ ...current, [key]: "" }));
    if (key === "districtId") {
      setDraftFilters((current) => ({ ...current, upazila: "" }));
      setAppliedFilters((current) => ({ ...current, upazila: "" }));
    }
    setPage(1);
  };

  const refetchList = () => {
    beginReload();
    setReloadNonce((nonce) => nonce + 1);
  };

  const hasActiveFilters =
    appliedFilters.search.trim() !== "" ||
    appliedFilters.bloodGroup !== "" ||
    appliedFilters.districtId !== "" ||
    appliedFilters.upazila !== "" ||
    appliedFilters.date !== "";

  const listState: "default" | "filtered" | "loading" | "empty" | "error" = error
    ? "error"
    : isLoading
      ? "loading"
      : total === 0
        ? "empty"
        : hasActiveFilters
          ? "filtered"
          : "default";

  const todayRequests = requests.filter((request) => request.isToday);
  const upcomingRequests = requests.filter((request) => !request.isToday);
  const pageNumbers = buildPageNumbers(page, totalPages);

  const appliedChips: { key: keyof Filters; label: string }[] = [
    ...(appliedFilters.search.trim()
      ? [{ key: "search" as const, label: `"${appliedFilters.search.trim()}"` }]
      : []),
    ...(appliedFilters.bloodGroup
      ? [{ key: "bloodGroup" as const, label: appliedFilters.bloodGroup }]
      : []),
    ...(appliedFilters.districtId
      ? [
          {
            key: "districtId" as const,
            label: getDistrictById(appliedFilters.districtId)?.name ?? "",
          },
        ]
      : []),
    ...(appliedFilters.upazila && appliedFilters.districtId
      ? [{ key: "upazila" as const, label: appliedFilters.upazila }]
      : []),
    ...(appliedFilters.date
      ? [{ key: "date" as const, label: `From ${formatDate(appliedFilters.date)}` }]
      : []),
  ].filter((chip) => chip.label !== "");

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
    >
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#081a30] via-[#0a1930] to-[#2a0f1e] text-white">
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-[8%] size-80 rounded-full bg-red-700/25 blur-3xl"
          animate={reduceMotion ? undefined : { opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative mx-auto w-full max-w-7xl px-4 pt-8 pb-16 sm:px-6 sm:pt-10 lg:px-8">
          <motion.nav
            variants={fadeUpVariants}
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400"
          >
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight aria-hidden="true" className="size-3.5" />
            <span aria-current="page" className="font-medium text-white">
              Donation Requests
            </span>
          </motion.nav>

          <motion.div variants={fadeUpVariants}>
            <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
              Blood Donation Requests
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              Every request represents someone waiting for hope.
            </p>
          </motion.div>

          <motion.dl
            variants={fadeUpVariants}
            className="mt-8 grid gap-3 sm:grid-cols-3"
          >
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-5 py-4 ring-1 ring-white/10 backdrop-blur">
              <div className="min-w-0">
                <dt className="text-xs font-medium tracking-wide text-slate-300 uppercase">
                  Total Pending Requests
                </dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">
                  {isLoading ? "—" : stats.totalPending.toLocaleString("en-US")}
                </dd>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/15">
                <ClipboardList aria-hidden="true" className="size-5" />
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-5 py-4 ring-1 ring-white/10 backdrop-blur">
              <div className="min-w-0">
                <dt className="text-xs font-medium tracking-wide text-slate-300 uppercase">
                  Requests Needed Today
                </dt>
                <dd className="mt-1 text-2xl font-bold tabular-nums">
                  {isLoading ? "—" : stats.totalToday.toLocaleString("en-US")}
                </dd>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-red-600/90">
                <Clock3 aria-hidden="true" className="size-5" />
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-white/10 px-5 py-4 ring-1 ring-white/10 backdrop-blur">
              <div className="min-w-0">
                <dt className="text-xs font-medium tracking-wide text-slate-300 uppercase">
                  Blood Groups in Demand
                </dt>
                <dd className="mt-1 truncate text-2xl font-bold">
                  {isLoading || stats.topBloodGroups.length === 0
                    ? "—"
                    : stats.topBloodGroups.join(", ")}
                </dd>
              </div>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-teal-500/90">
                <Droplet aria-hidden="true" className="size-5" />
              </span>
            </div>
          </motion.dl>
        </div>
      </section>

      {/* Filters */}
      <motion.section
        variants={fadeUpVariants}
        aria-label="Filter donation requests"
        className="relative z-10 mx-auto -mt-8 w-full max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <form
          onSubmit={(event) => {
            event.preventDefault();
            applySearch();
          }}
          className="rounded-3xl border border-border bg-card p-5 shadow-lg shadow-slate-900/5 sm:p-6"
        >
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
            <div className="space-y-2">
              <Label htmlFor="filter-search" className="text-sm font-medium">
                Patient or Hospital
              </Label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="filter-search"
                  type="search"
                  value={draftFilters.search}
                  onChange={(event) =>
                    setDraftFilters((current) => ({
                      ...current,
                      search: event.target.value,
                    }))
                  }
                  placeholder="Search patient or hospital..."
                  className="h-11 rounded-xl pl-10"
                />
              </div>
            </div>

            <SearchableSelect
              id="filter-bloodGroup"
              label="Blood Group"
              options={BLOOD_GROUP_OPTIONS}
              value={draftFilters.bloodGroup}
              onChange={(value) =>
                setDraftFilters((current) => ({ ...current, bloodGroup: value }))
              }
              placeholder="All groups"
              searchPlaceholder="Search group..."
            />

            <SearchableSelect
              id="filter-district"
              label="District"
              options={DISTRICT_OPTIONS}
              value={draftFilters.districtId}
              onChange={(value) =>
                setDraftFilters((current) => ({
                  ...current,
                  districtId: value,
                  upazila: "",
                }))
              }
              placeholder="All districts"
              searchPlaceholder="Search district..."
            />

            <SearchableSelect
              id="filter-upazila"
              label="Upazila"
              options={draftUpazilaOptions}
              value={draftFilters.upazila}
              onChange={(value) =>
                setDraftFilters((current) => ({ ...current, upazila: value }))
              }
              placeholder="All upazilas"
              searchPlaceholder="Search upazila..."
              disabled={!draftFilters.districtId}
              disabledHint="Select a district first"
            />

            <div className="space-y-2">
              <Label htmlFor="filter-date" className="text-sm font-medium">
                Donation Date
              </Label>
              <Input
                id="filter-date"
                type="date"
                value={draftFilters.date}
                onChange={(event) =>
                  setDraftFilters((current) => ({
                    ...current,
                    date: event.target.value,
                  }))
                }
                className="h-11 rounded-xl"
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span>Selected filters:</span>
              <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white dark:bg-white dark:text-slate-900">
                Status: Pending
              </span>
              {appliedChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground"
                >
                  {chip.label}
                  <button
                    type="button"
                    onClick={() => removeAppliedFilter(chip.key)}
                    aria-label={`Remove filter ${chip.label}`}
                    className="rounded-full p-0.5 transition-colors hover:bg-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <X aria-hidden="true" className="size-3" />
                  </button>
                </span>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                disabled={isLoading}
                className="h-10 rounded-xl px-4"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Clear Filters
              </Button>
              <Button
                type="submit"
                disabled={isLoading}
                aria-busy={isLoading}
                className="h-10 rounded-xl px-5"
              >
                <Search aria-hidden="true" className="size-4" />
                Search
              </Button>
            </div>
          </div>
        </form>
      </motion.section>

      {/* Results */}
      <section
        aria-label="Pending donation requests"
        className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8"
      >
        <motion.div
          variants={fadeUpVariants}
          className="flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">
              Pending Donation Requests
            </h2>
            <p className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
              <span aria-live="polite">
                {isLoading
                  ? "Loading requests…"
                  : `${requests.length} of ${total} requests`}
              </span>
              <span className="hidden items-center gap-1.5 sm:inline-flex">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-red-500" />
                Pending Only
              </span>
              {appliedFilters.districtId && (
                <span className="hidden items-center gap-1.5 sm:inline-flex">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-teal-500" />
                  {getDistrictById(appliedFilters.districtId)?.name}
                </span>
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-muted-foreground">
              Sort by:
              <span className="relative inline-flex">
                <select
                  value={sort}
                  onChange={(event) => {
                    beginReload();
                    setSort(event.target.value as "soonest" | "latest");
                    setPage(1);
                  }}
                  aria-label="Sort requests"
                  className="h-9 appearance-none rounded-lg border border-input bg-background pr-8 pl-3 text-sm font-medium text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  <option value="soonest">Soonest Required</option>
                  <option value="latest">Latest Required</option>
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                />
              </span>
            </label>

            <div
              aria-live="polite"
              className="hidden items-center rounded-full border border-border bg-muted/50 p-1 text-xs font-medium md:inline-flex"
            >
              {(
                [
                  { value: "default", label: "Default" },
                  { value: "filtered", label: "Filtered" },
                  { value: "loading", label: "Loading" },
                  { value: "empty", label: "Empty" },
                  { value: "error", label: "Error" },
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
        </motion.div>

        {error ? (
          <motion.div
            variants={fadeUpVariants}
            className="mt-6 flex flex-col items-center gap-3 rounded-3xl border border-border bg-card px-6 py-16 text-center shadow-sm"
          >
            <CircleAlert aria-hidden="true" className="size-10 text-red-500" />
            <p role="alert" className="text-sm font-medium text-foreground">
              {error}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={refetchList}
              className="rounded-lg"
            >
              Retry
            </Button>
          </motion.div>
        ) : isLoading ? (
          <div className="mt-6 grid gap-5 md:grid-cols-2" aria-hidden="true">
            {Array.from({ length: PAGE_LIMIT }).map((_, index) => (
              <div key={index} className="h-56 animate-pulse rounded-3xl bg-muted" />
            ))}
          </div>
        ) : total === 0 ? (
          <motion.div
            variants={fadeUpVariants}
            className="mt-6 flex flex-col items-center gap-3 rounded-3xl border border-border bg-card px-6 py-16 text-center shadow-sm"
          >
            <span className="flex size-14 items-center justify-center rounded-full bg-muted">
              <Inbox aria-hidden="true" className="size-7 text-muted-foreground" />
            </span>
            <p className="text-lg font-semibold text-foreground">
              No pending requests found
            </p>
            <p className="max-w-sm text-sm text-muted-foreground">
              {hasActiveFilters
                ? "No upcoming pending requests match your filters. Try clearing them to see all requests."
                : "There are no upcoming pending donation requests right now. Please check back soon."}
            </p>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="outline"
                onClick={clearFilters}
                className="mt-1 rounded-xl"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Clear Filters
              </Button>
            )}
          </motion.div>
        ) : (
          <>
            {todayRequests.length > 0 && (
              <div className="mt-8">
                <h3 className="flex items-center gap-2 text-sm font-bold tracking-wide text-red-700 uppercase dark:text-red-400">
                  <span aria-hidden="true" className="size-2 animate-pulse rounded-full bg-red-500" />
                  Needed Today – Priority Attention
                </h3>
                <div
                  key={`today-${page}-${appliedFilters.search}-${appliedFilters.bloodGroup}`}
                  className="mt-4 grid gap-5 md:grid-cols-2"
                >
                  {todayRequests.map((request, index) => (
                    <RequestCard
                      key={request._id}
                      request={request}
                      index={index}
                      reduceMotion={reduceMotion}
                    />
                  ))}
                </div>
              </div>
            )}

            {upcomingRequests.length > 0 && (
              <div className="mt-10">
                <h3 className="text-sm font-bold tracking-wide text-foreground uppercase">
                  Upcoming Scheduled Requests
                </h3>
                <div
                  key={`upcoming-${page}-${appliedFilters.search}-${appliedFilters.bloodGroup}`}
                  className="mt-4 grid gap-5 md:grid-cols-2"
                >
                  {upcomingRequests.map((request, index) => (
                    <RequestCard
                      key={request._id}
                      request={request}
                      index={index + todayRequests.length}
                      reduceMotion={reduceMotion}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Pagination */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
              <p aria-live="polite" className="text-sm text-muted-foreground">
                Page{" "}
                <span className="font-medium text-foreground tabular-nums">
                  {page}
                </span>{" "}
                of{" "}
                <span className="font-medium text-foreground tabular-nums">
                  {totalPages}
                </span>{" "}
                ({total} pending requests)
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
                          beginReload();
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
                            beginReload();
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
                          beginReload();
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
          </>
        )}
      </section>
    </motion.div>
  );
}
