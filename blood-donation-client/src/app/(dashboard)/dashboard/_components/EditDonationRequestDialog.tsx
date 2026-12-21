"use client";

import * as React from "react";
import { toast } from "sonner";
import {
  CalendarDays,
  CircleAlert,
  Clock3,
  Hospital,
  Loader2,
  NotebookText,
  User,
  type LucideIcon,
} from "lucide-react";

import {
  BLOOD_GROUPS,
  type BloodGroup,
  type BloodRequest,
} from "../../../../../types/blood-request";
import {
  DISTRICTS,
  getDistrictById,
  getUpazilasByDistrictId,
} from "@/lib/geo-data";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SearchableSelect } from "@/components/shared/SearchableSelect";
import { cn } from "@/lib/utils";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";
const BLOOD_GROUP_OPTIONS = BLOOD_GROUPS.map((group) => ({
  value: group,
  label: group,
}));
const DISTRICT_OPTIONS = DISTRICTS.map((district) => ({
  value: district.id,
  label: district.name,
}));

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

interface EditDonationRequestDialogProps {
  /** Request being edited; parent should key this component by request id so state resets per request. */
  request: BloodRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requesterEmail: string;
  onSaved?: () => void;
}

/** Reusable edit form dialog for donation requests (PATCH /donations/:id). */
export function EditDonationRequestDialog({
  request,
  open,
  onOpenChange,
  requesterEmail,
  onSaved,
}: EditDonationRequestDialogProps) {
  const [recipientName, setRecipientName] = React.useState(request?.recipientName ?? "");
  const [districtId, setDistrictId] = React.useState(
    () =>
      DISTRICTS.find((district) => district.name === request?.recipientDistrict)
        ?.id ?? "",
  );
  const [upazila, setUpazila] = React.useState(request?.recipientUpazila ?? "");
  const [hospitalName, setHospitalName] = React.useState(request?.hospitalName ?? "");
  const [fullAddress, setFullAddress] = React.useState(request?.fullAddress ?? "");
  const [bloodGroup, setBloodGroup] = React.useState(request?.bloodGroup ?? "");
  const [donationDate, setDonationDate] = React.useState(request?.donationDate ?? "");
  const [donationTime, setDonationTime] = React.useState(request?.donationTime ?? "");
  const [requestMessage, setRequestMessage] = React.useState(request?.requestMessage ?? "");

  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [isSaving, setIsSaving] = React.useState(false);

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
    if (!request || isSaving) return;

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
    setIsSaving(true);
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/v1/donations/${encodeURIComponent(request._id)}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            requesterEmail,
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
        throw new Error(message ?? "Failed to update donation request.");
      }

      toast.success(message ?? "Donation request updated successfully");
      onOpenChange(false);
      onSaved?.();
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Failed to update donation request.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!isSaving) onOpenChange(nextOpen);
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={handleSubmit} noValidate>
          <DialogHeader>
            <DialogTitle>Edit Donation Request</DialogTitle>
            <DialogDescription>
              Update the recipient, hospital, and donation details below.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-6 space-y-5">
            <div className="space-y-2">
              <Label htmlFor="edit-recipientName" className="text-sm font-medium">
                Recipient Name{" "}
                <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                  *
                </span>
                <span className="sr-only">(required)</span>
              </Label>
              <IconInput
                id="edit-recipientName"
                icon={User}
                type="text"
                value={recipientName}
                onChange={(event) => {
                  setRecipientName(event.target.value);
                  clearError("recipientName");
                }}
                placeholder="Enter patient or recipient full name"
                disabled={isSaving}
                aria-invalid={errors.recipientName ? true : undefined}
                aria-describedby={
                  errors.recipientName ? "edit-recipientName-error" : undefined
                }
              />
              <FieldError id="edit-recipientName-error" message={errors.recipientName} />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <SearchableSelect
                id="edit-recipientDistrict"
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
                disabled={isSaving}
                error={errors.recipientDistrict}
              />
              <SearchableSelect
                id="edit-recipientUpazila"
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
                disabled={isSaving || !districtId}
                error={errors.recipientUpazila}
              />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="edit-hospitalName" className="text-sm font-medium">
                  Hospital Name{" "}
                  <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                    *
                  </span>
                  <span className="sr-only">(required)</span>
                </Label>
                <IconInput
                  id="edit-hospitalName"
                  icon={Hospital}
                  type="text"
                  value={hospitalName}
                  onChange={(event) => {
                    setHospitalName(event.target.value);
                    clearError("hospitalName");
                  }}
                  placeholder="e.g., Dhaka Medical College Hospital"
                  disabled={isSaving}
                  aria-invalid={errors.hospitalName ? true : undefined}
                  aria-describedby={
                    errors.hospitalName ? "edit-hospitalName-error" : undefined
                  }
                />
                <FieldError id="edit-hospitalName-error" message={errors.hospitalName} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-fullAddress" className="text-sm font-medium">
                  Full Address Line{" "}
                  <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                    *
                  </span>
                  <span className="sr-only">(required)</span>
                </Label>
                <IconInput
                  id="edit-fullAddress"
                  icon={NotebookText}
                  type="text"
                  value={fullAddress}
                  onChange={(event) => {
                    setFullAddress(event.target.value);
                    clearError("fullAddress");
                  }}
                  placeholder="e.g., Zahir Raihan Rd, Dhaka"
                  disabled={isSaving}
                  aria-invalid={errors.fullAddress ? true : undefined}
                  aria-describedby={
                    errors.fullAddress ? "edit-fullAddress-error" : undefined
                  }
                />
                <FieldError id="edit-fullAddress-error" message={errors.fullAddress} />
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-3">
              <SearchableSelect
                id="edit-bloodGroup"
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
                disabled={isSaving}
                error={errors.bloodGroup}
              />

              <div className="space-y-2">
                <Label htmlFor="edit-donationDate" className="text-sm font-medium">
                  Donation Date{" "}
                  <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                    *
                  </span>
                  <span className="sr-only">(required)</span>
                </Label>
                <IconInput
                  id="edit-donationDate"
                  icon={CalendarDays}
                  type="date"
                  value={donationDate}
                  onChange={(event) => {
                    setDonationDate(event.target.value);
                    clearError("donationDate");
                  }}
                  disabled={isSaving}
                  aria-invalid={errors.donationDate ? true : undefined}
                  aria-describedby={
                    errors.donationDate ? "edit-donationDate-error" : undefined
                  }
                />
                <FieldError id="edit-donationDate-error" message={errors.donationDate} />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-donationTime" className="text-sm font-medium">
                  Donation Time{" "}
                  <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                    *
                  </span>
                  <span className="sr-only">(required)</span>
                </Label>
                <IconInput
                  id="edit-donationTime"
                  icon={Clock3}
                  type="time"
                  value={donationTime}
                  onChange={(event) => {
                    setDonationTime(event.target.value);
                    clearError("donationTime");
                  }}
                  disabled={isSaving}
                  aria-invalid={errors.donationTime ? true : undefined}
                  aria-describedby={
                    errors.donationTime ? "edit-donationTime-error" : undefined
                  }
                />
                <FieldError id="edit-donationTime-error" message={errors.donationTime} />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-requestMessage" className="text-sm font-medium">
                Request Message{" "}
                <span aria-hidden="true" className="text-red-600 dark:text-red-400">
                  *
                </span>
                <span className="sr-only">(required)</span>
              </Label>
              <Textarea
                id="edit-requestMessage"
                value={requestMessage}
                onChange={(event) => {
                  setRequestMessage(event.target.value);
                  clearError("requestMessage");
                }}
                placeholder="Explain why blood is needed…"
                rows={4}
                disabled={isSaving}
                aria-invalid={errors.requestMessage ? true : undefined}
                aria-describedby={
                  errors.requestMessage ? "edit-requestMessage-error" : undefined
                }
                className="min-h-28 resize-y px-3.5 py-2.5"
              />
              <FieldError
                id="edit-requestMessage-error"
                message={errors.requestMessage}
              />
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => onOpenChange(false)}
              className="rounded-xl"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="rounded-xl bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500"
            >
              {isSaving ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : null}
              {isSaving ? "Saving…" : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
