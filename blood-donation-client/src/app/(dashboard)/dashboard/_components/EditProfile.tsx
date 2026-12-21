"use client";

import * as React from "react";
import { motion, useReducedMotion } from "motion/react";
import { toast } from "sonner";
import {
  Check,
  CircleAlert,
  Loader2,
  Lock,
  Mail,
  User,
} from "lucide-react";

import { TUserUpdate } from "../../../../../types/user";
import { uploadPhotoToImgbb } from "@/lib/imgbb";
import {
  DISTRICTS,
  getDistrictById,
  getUpazilasByDistrictId,
} from "@/lib/geo-data";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhotoUploadField } from "@/components/auth/PhotoUploadField";
import { SearchableSelect } from "@/components/shared/SearchableSelect";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;
const BLOOD_GROUP_OPTIONS = BLOOD_GROUPS.map((group) => ({
  value: group,
  label: group,
}));
const DISTRICT_OPTIONS = DISTRICTS.map((district) => ({
  value: district.id,
  label: district.name,
}));
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5000";

async function updateUser(
  email: string,
  payload: TUserUpdate,
): Promise<{ success: boolean; message?: string }> {
  const response = await fetch(
    `${API_BASE_URL}/api/v1/users/${encodeURIComponent(email)}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  const data: unknown = await response.json().catch(() => null);
  const message =
    data &&
    typeof data === "object" &&
    "message" in data &&
    typeof data.message === "string"
      ? data.message
      : undefined;

  if (!response.ok) {
    throw new Error(message ?? "Profile update failed. Please try again.");
  }
  return { success: true, message };
}

export interface EditableUserProfile {
  name: string;
  email: string;
  image?: string | null;
  bloodGroup?: string | null;
  district?: string | null;
  upazila?: string | null;
  status?: string | null;
}

interface EditProfileProps {
  user: EditableUserProfile;
  onCancel: () => void;
  /** Called after a successful PATCH (parent refreshes the session + exits edit mode). */
  onSaved?: () => void | Promise<void>;
}

type FieldErrors = Partial<
  Record<"name" | "photo" | "bloodGroup" | "district" | "upazila", string>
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

export function EditProfile({ user, onCancel, onSaved }: EditProfileProps) {
  const reduceMotion = useReducedMotion();

  const initialDistrictId =
    DISTRICTS.find((district) => district.name === user.district)?.id ?? "";

  const [fullName, setFullName] = React.useState(user.name);
  const [bloodGroup, setBloodGroup] = React.useState(user.bloodGroup ?? "");
  const [districtId, setDistrictId] = React.useState(initialDistrictId);
  const [upazila, setUpazila] = React.useState(user.upazila ?? "");

  const [photoFile, setPhotoFile] = React.useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = React.useState<string | null>(
    user.image ?? null,
  );
  const photoPreviewUrlRef = React.useRef<string | null>(null);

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

  React.useEffect(() => {
    return () => {
      if (photoPreviewUrlRef.current) {
        URL.revokeObjectURL(photoPreviewUrlRef.current);
      }
    };
  }, []);

  const handlePhotoChange = (file: File | null) => {
    if (photoPreviewUrlRef.current) {
      URL.revokeObjectURL(photoPreviewUrlRef.current);
      photoPreviewUrlRef.current = null;
    }
    const nextPreviewUrl = file ? URL.createObjectURL(file) : (user.image ?? null);
    photoPreviewUrlRef.current = file ? nextPreviewUrl : null;
    setPhotoFile(file);
    setPhotoPreviewUrl(nextPreviewUrl);
    setErrors((current) => ({ ...current, photo: undefined }));
  };

  const handleDistrictChange = (nextDistrictId: string) => {
    setDistrictId(nextDistrictId);
    setUpazila("");
    setErrors((current) => ({
      ...current,
      district: undefined,
      upazila: undefined,
    }));
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!fullName.trim()) next.name = "Full name is required.";
    if (photoFile) {
      if (!["image/png", "image/jpeg"].includes(photoFile.type)) {
        next.photo = "Photo must be JPG or PNG.";
      } else if (photoFile.size > MAX_PHOTO_BYTES) {
        next.photo = "Photo must be 2 MB or smaller.";
      }
    }
    if (!bloodGroup) next.bloodGroup = "Blood group is required.";
    if (!districtId) next.district = "District is required.";
    if (!upazila) next.upazila = "Upazila is required.";
    return next;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSaving) return;

    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      const order = ["name", "photo", "bloodGroup", "district", "upazila"] as const;
      const targetId = order.find((key) => fieldErrors[key]);
      document
        .getElementById(targetId === "photo" ? "profile-photo" : (targetId ?? ""))
        ?.focus();
      return;
    }

    setIsSaving(true);
    try {
      const image = photoFile ? await uploadPhotoToImgbb(photoFile) : undefined;
      const district = getDistrictById(districtId);

      const payload: TUserUpdate = {
        name: fullName.trim(),
        bloodGroup: bloodGroup as TUserUpdate["bloodGroup"],
        district: district?.name ?? "",
        upazila,
        ...(image ? { image } : {}),
      };

      const result = await updateUser(user.email, payload);
      toast.success(result.message ?? "Profile updated successfully");
      await onSaved?.();
    } catch (caught) {
      toast.error(
        caught instanceof Error
          ? caught.message
          : "Profile update failed. Please try again.",
      );
      setIsSaving(false);
    }
  };

  return (
    <motion.section
      aria-label="Edit profile"
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Profile Information
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Update your name, avatar, blood group, or location below. Email
              remains permanent.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isSaving}
              className="h-10 rounded-lg px-5"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              aria-busy={isSaving}
              className="h-10 rounded-lg px-5"
            >
              {isSaving ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <Check aria-hidden="true" />
              )}
              {isSaving ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </div>

        <hr className="my-6 border-border" />

        <div className="space-y-5">
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="edit-fullName" className="text-sm font-medium">
                Full Name{" "}
                <span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">
                  *
                </span>
                <span className="sr-only">(required)</span>
              </Label>
              <div className="relative">
                <User
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  id="edit-fullName"
                  type="text"
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value);
                    setErrors((current) => ({ ...current, name: undefined }));
                  }}
                  placeholder="Your full name"
                  autoComplete="name"
                  disabled={isSaving}
                  aria-invalid={errors.name ? true : undefined}
                  aria-describedby={errors.name ? "edit-fullName-error" : undefined}
                  className="h-11 pl-10"
                />
              </div>
              <FieldError id="edit-fullName-error" message={errors.name} />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label className="text-sm font-medium">Email Address</Label>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Lock aria-hidden="true" className="size-3" />
                  Read-only
                </span>
              </div>
              <div
                aria-label={`Email ${user.email} (read-only)`}
                className="flex h-11 items-center gap-2.5 rounded-xl border border-border bg-muted/40 px-3.5 text-sm text-muted-foreground"
              >
                <Mail aria-hidden="true" className="size-4 shrink-0" />
                <span className="truncate">{user.email}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Email cannot be modified for account security.
              </p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-foreground">
              Profile Avatar
            </p>
            <PhotoUploadField
              file={photoFile}
              previewUrl={photoPreviewUrl}
              onFileChange={handlePhotoChange}
              error={errors.photo}
              disabled={isSaving}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <SearchableSelect
              id="edit-bloodGroup"
              label="Blood Group"
              required
              options={BLOOD_GROUP_OPTIONS}
              value={bloodGroup}
              onChange={(value) => {
                setBloodGroup(value);
                setErrors((current) => ({ ...current, bloodGroup: undefined }));
              }}
              placeholder="Select group"
              searchPlaceholder="Search group..."
              disabled={isSaving}
              error={errors.bloodGroup}
            />
            <SearchableSelect
              id="edit-district"
              label="District"
              required
              options={DISTRICT_OPTIONS}
              value={districtId}
              onChange={handleDistrictChange}
              placeholder="Search district..."
              disabled={isSaving}
              error={errors.district}
            />
          </div>

          <SearchableSelect
            id="edit-upazila"
            label="Upazila"
            required
            options={upazilaOptions}
            value={upazila}
            onChange={(value) => {
              setUpazila(value);
              setErrors((current) => ({ ...current, upazila: undefined }));
            }}
            placeholder="Search upazila..."
            disabled={isSaving || !districtId}
            disabledHint="Select a district first"
            error={errors.upazila}
          />
        </div>
      </form>
    </motion.section>
  );
}
