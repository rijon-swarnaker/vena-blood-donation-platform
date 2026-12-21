"use client";

import * as React from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { toast } from "sonner";
import {
  Ban,
  Building2,
  CalendarDays,
  CircleAlert,
  Clock3,
  Droplet,
  HeartPulse,
  Hospital,
  Loader2,
  Lock,
  Mail,
  NotebookText,
  Send,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";

import {
  BLOOD_GROUPS,
  type BloodGroup,
} from "../../../../../types/blood-request";
import { useSession } from "@/lib/auth-client";
import {
  DISTRICTS,
  getDistrictById,
  getUpazilasByDistrictId,
} from "@/lib/geo-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/shared/SearchableSelect";
import { cn } from "@/lib/utils";

const BLOOD_GROUP_OPTIONS = BLOOD_GROUPS.map((group) => ({
  value: group,
  label: group,
}));
const DISTRICT_OPTIONS = DISTRICTS.map((district) => ({
  value: district.id,
  label: district.name,
}));
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

type FieldErrors = Partial<
  Record<
    | "recipientName"
    | "recipientDistrict"
    | "recipientUpazila"
    | "hospitalName"
    | "fullAddress"
    | "bloodGroup"
    | "donationDate"
    | "donationTime"
    | "requestMessage",
    string
  >
>;

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p
      id={id}
      role="alert"
      className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400"
    >
      <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
      {message}
    </p>
  );
}

function SectionCard({
  icon: Icon,
  iconClassName,
  title,
  right,
  children,
}: {
  icon: LucideIcon;
  iconClassName?: string;
  title: string;
  right?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <motion.section
      variants={fadeUpVariants}
      className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8"
    >
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 text-base font-semibold tracking-tight text-foreground">
          <Icon
            aria-hidden="true"
            className={cn("size-5 text-muted-foreground", iconClassName)}
          />
          {title}
        </h2>
        {right}
      </div>
      {children}
    </motion.section>
  );
}

function IconInput({
  id,
  icon: Icon,
  ...props
}: React.ComponentProps<typeof Input> & { icon: LucideIcon }) {
  return (
    <div className="relative">
      <Icon
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
      />
      <Input id={id} {...props} className={cn("h-11 pl-10", props.className)} />
    </div>
  );
}

export function CreateDonationRequestForm() {
  const reduceMotion = useReducedMotion();
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [recipientName, setRecipientName] = React.useState("");
  const [districtId, setDistrictId] = React.useState("");
  const [upazila, setUpazila] = React.useState("");
  const [hospitalName, setHospitalName] = React.useState("");
  const [fullAddress, setFullAddress] = React.useState("");
  const [bloodGroup, setBloodGroup] = React.useState("");
  const [donationDate, setDonationDate] = React.useState("");
  const [donationTime, setDonationTime] = React.useState("");
  const [requestMessage, setRequestMessage] = React.useState("");

  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const today = React.useMemo(() => new Date().toISOString().slice(0, 10), []);
  const isBlocked = user?.status === "blocked";

  const upazilaOptions = React.useMemo(
    () =>
      getUpazilasByDistrictId(districtId).map((item) => ({
        value: item.name,
        label: item.name,
      })),
    [districtId],
  );

  const clearError = (key: keyof FieldErrors) =>
    setErrors((current) => ({ ...current, [key]: undefined }));

  const resetForm = () => {
    setRecipientName("");
    setDistrictId("");
    setUpazila("");
    setHospitalName("");
    setFullAddress("");
    setBloodGroup("");
    setDonationDate("");
    setDonationTime("");
    setRequestMessage("");
    setErrors({});
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!recipientName.trim()) next.recipientName = "Recipient name is required.";
    if (!districtId) next.recipientDistrict = "Recipient district is required.";
    if (!upazila) next.recipientUpazila = "Recipient upazila is required.";
    if (!hospitalName.trim()) next.hospitalName = "Hospital name is required.";
    if (!fullAddress.trim()) next.fullAddress = "Full address is required.";
    if (!bloodGroup) next.bloodGroup = "Blood group is required.";
    if (!donationDate) next.donationDate = "Donation date is required.";
    if (!donationTime) next.donationTime = "Donation time is required.";
    if (!requestMessage.trim()) next.requestMessage = "Request message is required.";
    return next;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting || isBlocked || !user) return;

    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      const order = [
        "recipientName",
        "recipientDistrict",
        "recipientUpazila",
        "hospitalName",
        "fullAddress",
        "bloodGroup",
        "donationDate",
        "donationTime",
        "requestMessage",
      ] as const;
      const targetId = order.find((key) => fieldErrors[key]);
      document.getElementById(targetId ?? "")?.focus();
      return;
    }

    const district = getDistrictById(districtId);
    setIsSubmitting(true);
    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/donations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requesterId: user.id,
          requesterName: user.name,
          requesterEmail: user.email,
          recipientName: recipientName.trim(),
          recipientDistrict: district?.name ?? "",
          recipientUpazila: upazila,
          hospitalName: hospitalName.trim(),
          fullAddress: fullAddress.trim(),
          bloodGroup: bloodGroup as BloodGroup,
          donationDate,
          donationTime,
          requestMessage: requestMessage.trim(),
        }),
      });

      const data: unknown = await response.json().catch(() => null);
      const message =
        data &&
        typeof data === "object" &&
        "message" in data &&
        typeof data.message === "string"
          ? data.message
          : undefined;

      if (!response.ok) {
        throw new Error(message ?? "Failed to create donation request.");
      }

      toast.success(message ?? "Donation request created successfully");
      resetForm();
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Failed to create donation request. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isPending || !user) {
    return (
      <div role="status" aria-label="Loading donation request form" className="mx-auto w-full max-w-4xl space-y-5">
        <div className="h-28 animate-pulse rounded-3xl bg-muted" />
        <div className="h-64 animate-pulse rounded-3xl bg-muted" />
        <div className="h-64 animate-pulse rounded-3xl bg-muted" />
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      className="mx-auto w-full max-w-4xl space-y-5"
    >
      {/* Header + account status */}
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
              Create Donation Request
            </h1>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Provide the details below to request a blood donation.
            </p>
          </div>
        </div>

        <div
          role="status"
          aria-label={`Account status: ${isBlocked ? "Blocked" : "Active"}`}
          className="flex items-center rounded-full border border-border bg-muted/50 p-1 text-xs font-semibold"
        >
          <span
            className={cn(
              "rounded-full px-3 py-1.5",
              !isBlocked
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "text-muted-foreground",
            )}
          >
            Active User
          </span>
          <span
            className={cn(
              "rounded-full px-3 py-1.5",
              isBlocked
                ? "bg-red-600 text-white dark:bg-red-500"
                : "text-muted-foreground",
            )}
          >
            Blocked User
          </span>
        </div>
      </motion.section>

      {isBlocked ? (
        <motion.section
          variants={fadeUpVariants}
          role="alert"
          className="flex flex-col items-center gap-3 rounded-3xl border border-red-200 bg-red-50 px-6 py-12 text-center dark:border-red-900 dark:bg-red-950/50"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900">
            <Ban aria-hidden="true" className="size-6 text-red-600 dark:text-red-300" />
          </span>
          <h2 className="text-lg font-semibold text-red-800 dark:text-red-100">
            Your account is blocked
          </h2>
          <p className="max-w-md text-sm text-red-700 dark:text-red-200">
            Blocked users cannot create donation requests. Please contact an
            administrator if you believe this is a mistake.
          </p>
        </motion.section>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <SectionCard
            icon={Users}
            title="Requester Information"
            right={
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/40 px-3 py-1 text-xs font-medium text-muted-foreground">
                <Lock aria-hidden="true" className="size-3.5" />
                Auto-filled &amp; read-only
              </span>
            }
          >
            <dl className="grid gap-5 sm:grid-cols-2">
              <div>
                <dt className="mb-2 text-sm font-medium text-foreground">
                  Requester Name
                </dt>
                <dd className="flex h-11 items-center gap-2.5 rounded-xl border border-border bg-muted/40 px-3.5 text-sm text-foreground">
                  <User aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{user.name}</span>
                </dd>
              </div>
              <div>
                <dt className="mb-2 text-sm font-medium text-foreground">
                  Requester Email
                </dt>
                <dd className="flex h-11 items-center gap-2.5 rounded-xl border border-border bg-muted/40 px-3.5 text-sm text-foreground">
                  <Mail aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
                  <span className="truncate">{user.email}</span>
                </dd>
              </div>
            </dl>
          </SectionCard>

          <SectionCard
            icon={Building2}
            title="Recipient & Hospital Information"
            right={
              <span className="text-xs font-medium text-muted-foreground">
                <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                  *
                </span>{" "}
                Required fields
              </span>
            }
          >
            <div className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="recipientName" className="text-sm font-medium">
                  Recipient Name{" "}
                  <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                    *
                  </span>
                  <span className="sr-only">(required)</span>
                </Label>
                <IconInput
                  id="recipientName"
                  icon={User}
                  type="text"
                  value={recipientName}
                  onChange={(event) => {
                    setRecipientName(event.target.value);
                    clearError("recipientName");
                  }}
                  placeholder="Enter patient or recipient full name"
                  autoComplete="off"
                  disabled={isSubmitting}
                  aria-invalid={errors.recipientName ? true : undefined}
                  aria-describedby={
                    errors.recipientName ? "recipientName-error" : undefined
                  }
                />
                <FieldError id="recipientName-error" message={errors.recipientName} />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <SearchableSelect
                  id="recipientDistrict"
                  label="Recipient District"
                  required
                  options={DISTRICT_OPTIONS}
                  value={districtId}
                  onChange={(value) => {
                    setDistrictId(value);
                    setUpazila("");
                    setErrors((current) => ({
                      ...current,
                      recipientDistrict: undefined,
                      recipientUpazila: undefined,
                    }));
                  }}
                  placeholder="Select district"
                  searchPlaceholder="Search district..."
                  disabled={isSubmitting}
                  error={errors.recipientDistrict}
                />
                <SearchableSelect
                  id="recipientUpazila"
                  label="Recipient Upazila"
                  required
                  options={upazilaOptions}
                  value={upazila}
                  onChange={(value) => {
                    setUpazila(value);
                    clearError("recipientUpazila");
                  }}
                  placeholder="Select district first"
                  searchPlaceholder="Search upazila..."
                  disabled={isSubmitting || !districtId}
                  error={errors.recipientUpazila}
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="hospitalName" className="text-sm font-medium">
                    Hospital Name{" "}
                    <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                      *
                    </span>
                    <span className="sr-only">(required)</span>
                  </Label>
                  <IconInput
                    id="hospitalName"
                    icon={Hospital}
                    type="text"
                    value={hospitalName}
                    onChange={(event) => {
                      setHospitalName(event.target.value);
                      clearError("hospitalName");
                    }}
                    placeholder="e.g., Dhaka Medical College Hospital"
                    autoComplete="organization"
                    disabled={isSubmitting}
                    aria-invalid={errors.hospitalName ? true : undefined}
                    aria-describedby={
                      errors.hospitalName ? "hospitalName-error" : undefined
                    }
                  />
                  <FieldError id="hospitalName-error" message={errors.hospitalName} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="fullAddress" className="text-sm font-medium">
                    Full Address Line{" "}
                    <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                      *
                    </span>
                    <span className="sr-only">(required)</span>
                  </Label>
                  <IconInput
                    id="fullAddress"
                    icon={NotebookText}
                    type="text"
                    value={fullAddress}
                    onChange={(event) => {
                      setFullAddress(event.target.value);
                      clearError("fullAddress");
                    }}
                    placeholder="e.g., Zahir Raihan Rd, Dhaka"
                    autoComplete="street-address"
                    disabled={isSubmitting}
                    aria-invalid={errors.fullAddress ? true : undefined}
                    aria-describedby={
                      errors.fullAddress ? "fullAddress-error" : undefined
                    }
                  />
                  <FieldError id="fullAddress-error" message={errors.fullAddress} />
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard
            icon={HeartPulse}
            iconClassName="text-red-600 dark:text-red-400"
            title="Donation Details"
          >
            <div className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-3">
                <SearchableSelect
                  id="bloodGroup"
                  label="Blood Group"
                  required
                  options={BLOOD_GROUP_OPTIONS}
                  value={bloodGroup}
                  onChange={(value) => {
                    setBloodGroup(value);
                    clearError("bloodGroup");
                  }}
                  placeholder="Select blood group"
                  searchPlaceholder="Search group..."
                  disabled={isSubmitting}
                  error={errors.bloodGroup}
                />

                <div className="space-y-2">
                  <Label htmlFor="donationDate" className="text-sm font-medium">
                    Donation Date{" "}
                    <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                      *
                    </span>
                    <span className="sr-only">(required)</span>
                  </Label>
                  <IconInput
                    id="donationDate"
                    icon={CalendarDays}
                    type="date"
                    min={today}
                    value={donationDate}
                    onChange={(event) => {
                      setDonationDate(event.target.value);
                      clearError("donationDate");
                    }}
                    disabled={isSubmitting}
                    aria-invalid={errors.donationDate ? true : undefined}
                    aria-describedby={
                      errors.donationDate ? "donationDate-error" : undefined
                    }
                  />
                  <FieldError id="donationDate-error" message={errors.donationDate} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="donationTime" className="text-sm font-medium">
                    Donation Time{" "}
                    <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                      *
                    </span>
                    <span className="sr-only">(required)</span>
                  </Label>
                  <IconInput
                    id="donationTime"
                    icon={Clock3}
                    type="time"
                    value={donationTime}
                    onChange={(event) => {
                      setDonationTime(event.target.value);
                      clearError("donationTime");
                    }}
                    disabled={isSubmitting}
                    aria-invalid={errors.donationTime ? true : undefined}
                    aria-describedby={
                      errors.donationTime ? "donationTime-error" : undefined
                    }
                  />
                  <FieldError id="donationTime-error" message={errors.donationTime} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="requestMessage" className="text-sm font-medium">
                  Request Message{" "}
                  <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                    *
                  </span>
                  <span className="sr-only">(required)</span>
                </Label>
                <Textarea
                  id="requestMessage"
                  value={requestMessage}
                  onChange={(event) => {
                    setRequestMessage(event.target.value);
                    clearError("requestMessage");
                  }}
                  placeholder="Explain why blood is needed (e.g., scheduled surgery, emergency transfusion, ward or contact instructions for verified donors)…"
                  rows={4}
                  disabled={isSubmitting}
                  aria-invalid={errors.requestMessage ? true : undefined}
                  aria-describedby={
                    errors.requestMessage ? "requestMessage-error" : undefined
                  }
                  className="min-h-28 resize-y px-3.5 py-2.5"
                />
                <FieldError
                  id="requestMessage-error"
                  message={errors.requestMessage}
                />
              </div>
            </div>
          </SectionCard>

          <motion.section
            variants={fadeUpVariants}
            className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-card px-5 py-4 shadow-sm sm:px-8"
          >
            <p className="text-sm text-muted-foreground">
              New requests are automatically published with{" "}
              <span className="font-medium text-foreground">Pending</span>{" "}
              status.
            </p>
            <div className="flex items-center gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={resetForm}
                disabled={isSubmitting}
                className="h-11 rounded-xl px-5"
              >
                Reset Form
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                aria-busy={isSubmitting}
                className="h-11 rounded-xl px-5"
              >
                {isSubmitting ? (
                  <Loader2 aria-hidden="true" className="animate-spin" />
                ) : (
                  <Send aria-hidden="true" />
                )}
                {isSubmitting ? "Submitting…" : "Submit Donation Request"}
              </Button>
            </div>
          </motion.section>
        </form>
      )}
    </motion.div>
  );
}
