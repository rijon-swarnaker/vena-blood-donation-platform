"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  Activity,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Clock3,
  Droplet,
  Heart,
  HeartPulse,
  Hospital,
  Loader2,
  Map,
  MapPin,
  Navigation,
  SearchX,
  User,
  type LucideIcon,
} from "lucide-react";

import {
  type BloodRequest,
  type BloodRequestStatus,
} from "../../../../../types/blood-request";
import { toast } from "sonner";

import { useSession } from "@/lib/auth-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { getInitials } from "@/components/shared/UserMenu";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

const STATUS_BADGES: Record<
  BloodRequestStatus,
  { label: string; Icon: LucideIcon; classes: string }
> = {
  pending: {
    label: "Pending",
    Icon: Clock3,
    classes: "bg-amber-500/15 text-amber-300 ring-amber-400/30",
  },
  inprogress: {
    label: "In Progress",
    Icon: Activity,
    classes: "bg-indigo-500/15 text-indigo-300 ring-indigo-400/30",
  },
  done: {
    label: "Done",
    Icon: CheckCircle2,
    classes: "bg-teal-500/15 text-teal-300 ring-teal-400/30",
  },
  canceled: {
    label: "Canceled",
    Icon: Clock3,
    classes: "bg-white/10 text-slate-300 ring-white/20",
  },
};

const STATUS_PREVIEW: { value: BloodRequestStatus; label: string }[] = [
  { value: "pending", label: "Pending" },
  { value: "inprogress", label: "In-Progress" },
  { value: "done", label: "Completed" },
  { value: "canceled", label: "Canceled" },
];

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
    day: "numeric",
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

function DetailField({
  icon: Icon,
  iconClassName,
  label,
  children,
}: {
  icon: LucideIcon;
  iconClassName?: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <dt className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        <Icon
          aria-hidden="true"
          className={cn("size-3.5 shrink-0", iconClassName)}
        />
        {label}
      </dt>
      <dd className="text-sm font-medium text-foreground">{children}</dd>
    </div>
  );
}

type LoadState =
  | { kind: "loading" }
  | { kind: "ready"; request: BloodRequest }
  | { kind: "not-found" }
  | { kind: "error"; message: string };

export function DonationDetails({ id }: { id: string }) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const { data: session, isPending: isSessionPending } = useSession();
  const [state, setState] = React.useState<LoadState>({ kind: "loading" });
  const [reloadNonce, setReloadNonce] = React.useState(0);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [isConfirming, setIsConfirming] = React.useState(false);

  // Details are private: guests are sent to login (and returned here after sign-in).
  React.useEffect(() => {
    if (!isSessionPending && !session?.user) {
      router.replace(
        `/login?redirect=${encodeURIComponent(`/donations/${id}`)}`,
      );
    }
  }, [isSessionPending, session, id, router]);

  React.useEffect(() => {
    if (isSessionPending || !session?.user) return;

    const controller = new AbortController();

    fetch(`${API_BASE_URL}/api/v1/donations/${encodeURIComponent(id)}`, {
      signal: controller.signal,
    })
      .then(async (response) => {
        if (response.status === 404 || response.status === 400) {
          setState({ kind: "not-found" });
          return;
        }
        const payload: unknown = await response.json().catch(() => null);
        const data =
          payload && typeof payload === "object" && "data" in payload
            ? (payload as { data?: BloodRequest }).data
            : undefined;
        if (!response.ok || !data) {
          const message =
            payload &&
            typeof payload === "object" &&
            "message" in payload &&
            typeof payload.message === "string"
              ? payload.message
              : "Failed to load donation request.";
          throw new Error(message);
        }
        setState({ kind: "ready", request: data });
      })
      .catch((caught) => {
        if (caught instanceof DOMException && caught.name === "AbortError") return;
        setState({
          kind: "error",
          message:
            caught instanceof Error
              ? caught.message
              : "Failed to load donation request.",
        });
      });

    return () => controller.abort();
  }, [id, reloadNonce, isSessionPending, session]);

  if (state.kind === "loading") {
    return (
      <div role="status" aria-label="Loading donation request details" className="animate-pulse">
        <div className="bg-[#081a30]">
          <div className="mx-auto h-44 w-full max-w-7xl px-4 sm:px-6 lg:px-8" />
        </div>
        <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-8">
          <div className="space-y-6">
            <div className="h-72 rounded-3xl bg-muted" />
            <div className="h-56 rounded-3xl bg-muted" />
          </div>
          <div className="h-64 rounded-3xl bg-muted" />
        </div>
      </div>
    );
  }

  if (state.kind === "not-found" || state.kind === "error") {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center gap-3 px-4 py-24 text-center sm:px-6">
        {state.kind === "not-found" ? (
          <>
            <span className="flex size-16 items-center justify-center rounded-full bg-muted">
              <SearchX aria-hidden="true" className="size-8 text-muted-foreground" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Donation request not found
            </h1>
            <p className="max-w-md text-sm text-muted-foreground">
              This request may have been removed or the link is incorrect.
            </p>
          </>
        ) : (
          <>
            <span className="flex size-16 items-center justify-center rounded-full bg-red-50 dark:bg-red-950">
              <CircleAlert aria-hidden="true" className="size-8 text-red-500" />
            </span>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Couldn’t load this request
            </h1>
            <p role="alert" className="max-w-md text-sm text-muted-foreground">
              {state.message}
            </p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setState({ kind: "loading" });
                setReloadNonce((nonce) => nonce + 1);
              }}
              className="mt-1 rounded-xl"
            >
              Retry
            </Button>
          </>
        )}
        <Link
          href="/donation-requests"
          className={cn(
            buttonVariants({ variant: "default" }),
            "mt-2 h-11 rounded-xl px-5",
          )}
        >
          Back to Donation Requests
        </Link>
      </div>
    );
  }

  const request = state.request;
  const badge = STATUS_BADGES[request.status];
  const statusIcon = badge.Icon;
  const firstName = request.recipientName.trim().split(/\s+/)[0] ?? request.recipientName;
  const isPending = request.status === "pending";
  const formattedDate = formatDate(request.donationDate);
  const formattedTime = formatTime(request.donationTime);

  const currentUser = session?.user;
  const isRequester =
    !!currentUser &&
    (currentUser.id === request.requesterId ||
      currentUser.email.toLowerCase() === request.requesterEmail.toLowerCase());
  // Any signed-in non-requester (donor, volunteer, or admin) may confirm.
  const canDonate = isPending && !isRequester;

  const handleConfirmDonate = async () => {
    if (!currentUser || isConfirming) return;
    setIsConfirming(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/donations/${encodeURIComponent(request._id)}/assign`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            donorId: currentUser.id,
            donorEmail: currentUser.email,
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
        throw new Error(message ?? "Failed to confirm donation request.");
      }

      toast.success(message ?? "Donation request confirmed successfully");
      setConfirmOpen(false);
      setState({ kind: "loading" });
      setReloadNonce((nonce) => nonce + 1);
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Failed to confirm donation request.",
      );
      // Sync with the server (e.g. another donor claimed it first).
      setConfirmOpen(false);
      setState({ kind: "loading" });
      setReloadNonce((nonce) => nonce + 1);
    } finally {
      setIsConfirming(false);
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
    >
      {/* Hero band */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#081a30] via-[#0a1930] to-[#2a0f1e] text-white">
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-[10%] size-72 rounded-full bg-red-700/25 blur-3xl"
          animate={reduceMotion ? undefined : { opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="relative mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <motion.nav
            variants={fadeUpVariants}
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400"
          >
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight aria-hidden="true" className="size-3.5" />
            <Link
              href="/donation-requests"
              className="transition-colors hover:text-white"
            >
              Donation Requests
            </Link>
            <ChevronRight aria-hidden="true" className="size-3.5" />
            <span aria-current="page" className="font-medium text-white">
              Request Details
            </span>
          </motion.nav>

          <motion.div
            variants={fadeUpVariants}
            className="mt-6 flex flex-wrap items-center justify-between gap-5"
          >
            <div className="flex min-w-0 items-center gap-4">
              <span className="flex size-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-red-600 shadow-lg shadow-red-900/40">
                <span className="text-2xl leading-none font-bold">
                  {request.bloodGroup}
                </span>
                <span className="mt-1 text-[10px] font-semibold tracking-widest text-red-100 uppercase">
                  Blood
                </span>
              </span>
              <div className="min-w-0">
                <span
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1",
                    badge.classes,
                  )}
                >
                  {React.createElement(statusIcon, {
                    "aria-hidden": true,
                    className: "size-3.5",
                  })}
                  {badge.label}
                </span>
                <h1 className="mt-2 truncate text-3xl font-bold tracking-tight sm:text-4xl">
                  {request.recipientName}
                </h1>
              </div>
            </div>

            <div className="flex items-center divide-x divide-white/15 rounded-2xl bg-white/10 ring-1 ring-white/15 backdrop-blur">
              <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className="flex size-9 items-center justify-center rounded-full bg-red-600/90">
                  <CalendarDays aria-hidden="true" className="size-4.5" />
                </span>
                <span>
                  <span className="block text-[11px] font-medium tracking-wide text-slate-300 uppercase">
                    Required Date
                  </span>
                  <span className="block text-sm font-semibold whitespace-nowrap">
                    {formattedDate}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <span className="flex size-9 items-center justify-center rounded-full bg-red-600/90">
                  <Clock3 aria-hidden="true" className="size-4.5" />
                </span>
                <span>
                  <span className="block text-[11px] font-medium tracking-wide text-slate-300 uppercase">
                    Required Time
                  </span>
                  <span className="block text-sm font-semibold whitespace-nowrap tabular-nums">
                    {formattedTime}
                  </span>
                </span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Main content */}
      <div className="mx-auto grid w-full max-w-7xl items-start gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_360px] lg:px-8">
        <div className="space-y-6">
          <motion.section
            variants={fadeUpVariants}
            aria-label="Patient and donation information"
            className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7"
          >
            <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-foreground">
              <ClipboardList
                aria-hidden="true"
                className="size-5 text-muted-foreground"
              />
              Patient &amp; Donation Information
            </h2>

            <dl className="mt-6 grid gap-x-6 gap-y-6 sm:grid-cols-2">
              <DetailField icon={User} label="Patient Name">
                {request.recipientName}
              </DetailField>
              <DetailField
                icon={Droplet}
                iconClassName="text-red-600 dark:text-red-400"
                label="Required Blood Group"
              >
                <span className="inline-flex min-w-9 items-center justify-center rounded-md bg-red-50 px-2 py-0.5 text-xs font-bold text-red-700 dark:bg-red-950 dark:text-red-300">
                  {request.bloodGroup}
                </span>
              </DetailField>
              <DetailField icon={Hospital} label="Hospital Name">
                {request.hospitalName}
              </DetailField>
              <DetailField icon={MapPin} label="District & Upazila">
                {request.recipientDistrict} · {request.recipientUpazila}
              </DetailField>
              <DetailField icon={Navigation} label="Full Address">
                {request.fullAddress}
              </DetailField>
              <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2 sm:gap-0">
                <DetailField icon={CalendarDays} label="Donation Date">
                  {formattedDate}
                </DetailField>
                <DetailField
                  icon={Clock3}
                  label="Donation Time"
                >
                  <span className="tabular-nums">{formattedTime}</span>
                </DetailField>
              </div>
            </dl>

            <div className="mt-7">
              <h3 className="text-sm font-medium text-muted-foreground">
                Request Description
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-foreground">
                {request.requestMessage}
              </p>
            </div>
          </motion.section>

          <motion.section
            variants={fadeUpVariants}
            aria-label="Hospital location"
            className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7"
          >
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-full bg-teal-50 dark:bg-teal-950">
                <MapPin
                  aria-hidden="true"
                  className="size-5 text-teal-600 dark:text-teal-400"
                />
              </span>
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-foreground">
                  Hospital Location
                </h2>
                <p className="text-sm text-muted-foreground">
                  {request.recipientUpazila}, {request.recipientDistrict}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-red-100 bg-red-50/60 p-4 dark:border-red-900/60 dark:bg-red-950/30">
              <div className="min-w-0">
                <p className="font-semibold text-foreground">
                  {request.hospitalName}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {request.fullAddress}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  District: {request.recipientDistrict} · Upazila:{" "}
                  {request.recipientUpazila}
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-red-700 shadow-sm dark:bg-slate-900 dark:text-red-300">
                <Hospital aria-hidden="true" className="size-3.5" />
                Hospital Facility
              </span>
            </div>

            <div className="mt-4 flex h-44 flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-muted/30 px-6 text-center">
              <Map aria-hidden="true" className="size-8 text-muted-foreground" />
              <p className="text-sm font-semibold text-foreground">
                Hospital Area Map Placeholder
              </p>
              <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
                Interactive map preview for {request.recipientUpazila},{" "}
                {request.recipientDistrict} appears here when location
                services are enabled.
              </p>
            </div>
          </motion.section>

          <motion.section
            variants={fadeUpVariants}
            aria-label="Before you donate"
            className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7"
          >
            <h2 className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-foreground">
              <span className="flex size-8 items-center justify-center rounded-full bg-slate-900 dark:bg-white">
                <HeartPulse
                  aria-hidden="true"
                  className="size-4.5 text-white dark:text-slate-900"
                />
              </span>
              Before You Donate
            </h2>
            <ul className="mt-5 grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
              {[
                "Drink plenty of water and have a balanced meal before arriving at the hospital.",
                "Carry a valid photo ID for standard hospital blood bank registration.",
                "Plan for a short rest and light refreshments after your donation.",
                "Hospital staff will conduct standard pre-donation screening on site.",
              ].map((tip) => (
                <li key={tip} className="flex gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <CheckCircle2
                    aria-hidden="true"
                    className="mt-0.5 size-4.5 shrink-0 text-teal-600 dark:text-teal-400"
                  />
                  {tip}
                </li>
              ))}
            </ul>
          </motion.section>
        </div>

        {/* Right rail */}
        <div className="space-y-6">
          <motion.section
            variants={fadeUpVariants}
            aria-label="Request availability"
            className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                Request Availability
              </h2>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
                  badge.classes.replace("ring-1", "").replace(/ring-\S+/g, ""),
                  request.status === "pending" &&
                    "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300",
                  request.status === "inprogress" &&
                    "bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300",
                  request.status === "done" &&
                    "bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300",
                  request.status === "canceled" &&
                    "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
                )}
              >
                {React.createElement(statusIcon, {
                  "aria-hidden": true,
                  className: "size-3.5",
                })}
                {badge.label}
              </span>
            </div>

            <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground">
              {isPending
                ? isRequester
                  ? "This is your request"
                  : `Ready to help ${firstName}?`
                : "This request is no longer pending"}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
              {isPending
                ? isRequester
                  ? "You created this donation request, so you cannot donate to it yourself. Another user can confirm it from their account."
                  : "Confirming this request assigns you as the donor. Only one person can confirm a pending request."
                : "Donation for this request has already been assigned or closed, so new confirmations are not accepted."}
            </p>

            {canDonate && (
              <>
                <Button
                  type="button"
                  onClick={() => setConfirmOpen(true)}
                  className="mt-4 h-11 w-full rounded-xl bg-red-600 text-base text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
                >
                  <Heart aria-hidden="true" className="size-4.5" />
                  Donate Now
                </Button>

                <AlertDialog
                  open={confirmOpen}
                  onOpenChange={(open) => {
                    if (!isConfirming) setConfirmOpen(open);
                  }}
                >
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Confirm donation</AlertDialogTitle>
                      <AlertDialogDescription>
                        Confirming assigns you as the donor for{" "}
                        {request.recipientName}&apos;s request. The status
                        will change from Pending to In Progress and your name
                        and email will be shown as the assigned donor.
                      </AlertDialogDescription>
                    </AlertDialogHeader>

                    <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-border bg-muted/40 p-4 text-sm">
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          Blood Group
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {request.bloodGroup}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">
                          Hospital
                        </dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {request.hospitalName}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Date</dt>
                        <dd className="mt-0.5 font-semibold text-foreground">
                          {formattedDate}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-muted-foreground">Time</dt>
                        <dd className="mt-0.5 font-semibold tabular-nums text-foreground">
                          {formattedTime}
                        </dd>
                      </div>
                    </dl>

                    <AlertDialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={isConfirming}
                        onClick={() => setConfirmOpen(false)}
                        className="rounded-xl"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        disabled={isConfirming}
                        aria-busy={isConfirming}
                        onClick={handleConfirmDonate}
                        className="rounded-xl bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
                      >
                        {isConfirming ? (
                          <Loader2 aria-hidden="true" className="animate-spin" />
                        ) : (
                          <Heart aria-hidden="true" />
                        )}
                        {isConfirming ? "Confirming…" : "Confirm Donation"}
                      </Button>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </>
            )}

            <div className="mt-5 border-t border-border pt-4">
              <p className="text-xs text-muted-foreground">
                Preview request status:
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {STATUS_PREVIEW.map((preview) => (
                  <span
                    key={preview.value}
                    aria-current={
                      preview.value === request.status ? "true" : undefined
                    }
                    className={cn(
                      "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                      preview.value === request.status
                        ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {preview.label}
                  </span>
                ))}
              </div>
            </div>
          </motion.section>

          <motion.section
            variants={fadeUpVariants}
            aria-label="Request creator"
            className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
          >
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Request Creator
            </h2>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
                {getInitials({
                  name: request.requesterName,
                  email: request.requesterEmail,
                })}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {request.requesterName}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Public Profile · {request.recipientDistrict}
                </p>
              </div>
            </div>
            <p className="mt-4 border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
              Only approved public requester information is displayed prior to
              donation confirmation.
            </p>
          </motion.section>

          <motion.section
            variants={fadeUpVariants}
            aria-label="Assigned donor"
            className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-6"
          >
            <h2 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              Assigned Donor
            </h2>
            {request.assignedDonorName ? (
              <div className="mt-4 flex items-center gap-3">
                <Avatar size="lg" className="size-12">
                  {request.assignedDonorImage ? (
                    <AvatarImage
                      src={request.assignedDonorImage}
                      alt={request.assignedDonorName}
                    />
                  ) : null}
                  <AvatarFallback className="bg-primary text-sm font-bold text-primary-foreground">
                    {getInitials({
                      name: request.assignedDonorName,
                      email: request.assignedDonorEmail,
                    })}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {request.assignedDonorName}
                  </p>
                  <p
                    className="truncate text-xs text-muted-foreground"
                    title={request.assignedDonorEmail ?? undefined}
                  >
                    {request.assignedDonorEmail}
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-3">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full border border-dashed border-border bg-muted/40">
                  <User
                    aria-hidden="true"
                    className="size-5 text-muted-foreground"
                  />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-foreground">
                    Not assigned yet
                  </p>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    The donor who confirms this request will appear here.
                  </p>
                </div>
              </div>
            )}
          </motion.section>
        </div>
      </div>
    </motion.div>
  );
}
