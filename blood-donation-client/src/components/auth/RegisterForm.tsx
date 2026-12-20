"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  Loader2,
} from "lucide-react";

import { authClient } from "@/lib/auth-client";
import {
  DISTRICTS,
  getDistrictById,
  getUpazilasByDistrictId,
} from "@/lib/geo-data";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PhotoUploadField } from "@/components/auth/PhotoUploadField";
import { PasswordField } from "@/components/auth/PasswordField";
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

type FieldErrors = Partial<Record<string, string>>;
type SubmitStatus = "idle" | "uploading" | "submitting";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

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

async function uploadPhotoToImgbb(file: File): Promise<string> {
  const apiKey = process.env.NEXT_PUBLIC_IMGBB_API_KEY;
  if (!apiKey) {
    throw new Error(
      "Photo upload is not configured (missing ImgBB API key). Please set NEXT_PUBLIC_IMGBB_API_KEY or remove the photo.",
    );
  }

  const formData = new FormData();
  formData.append("image", file);

  const response = await fetch(`https://api.imgbb.com/1/upload?key=${apiKey}`, {
    method: "POST",
    body: formData,
  });
  const payload: unknown = await response.json().catch(() => null);
  const url =
    payload &&
    typeof payload === "object" &&
    "data" in payload &&
    payload.data &&
    typeof payload.data === "object" &&
    "url" in payload.data &&
    typeof payload.data.url === "string"
      ? payload.data.url
      : null;

  if (!response.ok || !url) {
    throw new Error("Photo upload failed. Please try a different image or continue without a photo.");
  }
  return url;
}

export function RegisterForm() {
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [bloodGroup, setBloodGroup] = React.useState("");
  const [districtId, setDistrictId] = React.useState("");
  const [upazila, setUpazila] = React.useState("");
  const [termsAccepted, setTermsAccepted] = React.useState(false);

  const [photoFile, setPhotoFile] = React.useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = React.useState<string | null>(null);
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = React.useState<string | null>(null);

  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState(false);
  const [status, setStatus] = React.useState<SubmitStatus>("idle");

  const isBusy = status !== "idle";
  const upazilaOptions = React.useMemo(
    () =>
      getUpazilasByDistrictId(districtId).map((item) => ({
        value: item.name,
        label: item.name,
      })),
    [districtId],
  );

  const photoPreviewUrlRef = React.useRef<string | null>(null);

  // Revoke the last preview object URL on unmount.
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
    const nextPreviewUrl = file ? URL.createObjectURL(file) : null;
    photoPreviewUrlRef.current = nextPreviewUrl;
    setPhotoFile(file);
    setPhotoPreviewUrl(nextPreviewUrl);
    setUploadedPhotoUrl(null);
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

    if (photoFile) {
      if (!["image/png", "image/jpeg"].includes(photoFile.type)) {
        next.photo = "Photo must be JPG or PNG.";
      } else if (photoFile.size > MAX_PHOTO_BYTES) {
        next.photo = "Photo must be 2 MB or smaller.";
      }
    }
    if (!fullName.trim()) next.fullName = "Full name is required.";
    if (!email.trim()) next.email = "Email address is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!bloodGroup) next.bloodGroup = "Blood group is required.";
    if (!districtId) next.district = "District is required.";
    if (!upazila) next.upazila = "Upazila is required.";
    if (!password) next.password = "Password is required.";
    else if (password.length < 8) next.password = "Password must be at least 8 characters.";
    else if (password.length > 128) next.password = "Password must be at most 128 characters.";
    if (!confirmPassword) next.confirmPassword = "Please re-enter your password.";
    else if (confirmPassword !== password) {
      next.confirmPassword = "Passwords do not match.";
    }
    if (!termsAccepted) {
      next.terms = "Please accept the Platform Terms & Donor Privacy Policy.";
    }

    return next;
  };

  const focusFirstError = (fieldErrors: FieldErrors) => {
    const order = [
      "photo",
      "fullName",
      "email",
      "bloodGroup",
      "district",
      "upazila",
      "password",
      "confirmPassword",
      "terms",
    ] as const;
    const targetId = order.find((key) => fieldErrors[key]);
    const idMap: Record<string, string> = {
      photo: "profile-photo",
      terms: "terms",
    };
    document.getElementById(idMap[targetId ?? ""] ?? targetId)?.focus();
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;

    setFormError(null);
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      focusFirstError(fieldErrors);
      return;
    }

    try {
      let imageUrl = uploadedPhotoUrl;
      if (photoFile && !imageUrl) {
        setStatus("uploading");
        imageUrl = await uploadPhotoToImgbb(photoFile);
        setUploadedPhotoUrl(imageUrl);
      }

      setStatus("submitting");
      const district = getDistrictById(districtId);
      const { error } = await authClient.signUp.email({
        name: fullName.trim(),
        email: email.trim(),
        password,
        image: imageUrl ?? undefined,
        bloodGroup,
        district: district?.name ?? "",
        upazila,
        termsAccepted: true,
        callbackURL: "/login",
      });

      if (error) {
        setStatus("idle");
        setFormError(
          error.message ??
            "Registration failed. Please check your details and try again.",
        );
        return;
      }

      setSuccess(true);
      window.setTimeout(() => router.push("/login"), 1200);
    } catch (caught) {
      setStatus("idle");
      setFormError(
        caught instanceof Error
          ? caught.message
          : "Something went wrong. Please try again.",
      );
    }
  };

  const submitLabel =
    status === "uploading"
      ? "Uploading photo."
      : status === "submitting"
        ? "Creating account."
        : "Create Donor Account";

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      className="w-full max-w-2xl rounded-3xl border border-border bg-card p-5 shadow-xl shadow-slate-900/5 sm:p-8"
    >
      <motion.div variants={itemVariants}>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Become a Donor
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Fields marked{" "}
          <span aria-hidden="true" className="text-red-600 dark:text-red-400">
            *
          </span>{" "}
          are required to match you with nearby requests.
        </p>
      </motion.div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <motion.div variants={itemVariants}>
          <PhotoUploadField
            file={photoFile}
            previewUrl={photoPreviewUrl}
            onFileChange={handlePhotoChange}
            error={errors.photo}
            disabled={isBusy}
          />
        </motion.div>

        <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="fullName" className="text-sm font-medium">
              Full Name{" "}
              <span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">
                *
              </span>
              <span className="sr-only">(required)</span>
            </Label>
            <Input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              placeholder="Nadia Rahman"
              autoComplete="name"
              disabled={isBusy}
              aria-invalid={errors.fullName ? true : undefined}
              aria-describedby={errors.fullName ? "fullName-error" : undefined}
              className="h-11"
            />
            <FieldError id="fullName-error" message={errors.fullName} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-sm font-medium">
              Email Address{" "}
              <span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">
                *
              </span>
              <span className="sr-only">(required)</span>
            </Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="nadia@example.com"
              autoComplete="email"
              disabled={isBusy}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "email-error" : undefined}
              className="h-11"
            />
            <FieldError id="email-error" message={errors.email} />
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-3">
          <SearchableSelect
            id="bloodGroup"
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
            disabled={isBusy}
            error={errors.bloodGroup}
          />
          <SearchableSelect
            id="district"
            label="District"
            required
            options={DISTRICT_OPTIONS}
            value={districtId}
            onChange={handleDistrictChange}
            placeholder="Search district..."
            disabled={isBusy}
            error={errors.district}
          />
          <SearchableSelect
            id="upazila"
            label="Upazila"
            required
            options={upazilaOptions}
            value={upazila}
            onChange={(value) => {
              setUpazila(value);
              setErrors((current) => ({ ...current, upazila: undefined }));
            }}
            placeholder="Search upazila..."
            disabled={isBusy || !districtId}
            disabledHint="Select a district first"
            error={errors.upazila}
          />
        </motion.div>

        <motion.div variants={itemVariants} className="grid gap-4 sm:grid-cols-2">
          <PasswordField
            id="password"
            label="Password"
            required
            value={password}
            onChange={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            placeholder="Create password"
            autoComplete="new-password"
            error={errors.password}
            disabled={isBusy}
            showStrength
          />
          <PasswordField
            id="confirmPassword"
            label="Confirm Password"
            required
            value={confirmPassword}
            onChange={(value) => {
              setConfirmPassword(value);
              setErrors((current) => ({ ...current, confirmPassword: undefined }));
            }}
            placeholder="Re-enter password"
            autoComplete="new-password"
            error={errors.confirmPassword}
            disabled={isBusy}
          />
        </motion.div>

        <motion.div variants={itemVariants} className="space-y-2">
          <div className="flex items-start gap-3">
            <Checkbox
              id="terms"
              checked={termsAccepted}
              onCheckedChange={(checked) => {
                setTermsAccepted(checked === true);
                setErrors((current) => ({ ...current, terms: undefined }));
              }}
              disabled={isBusy}
              aria-invalid={errors.terms ? true : undefined}
              aria-describedby={errors.terms ? "terms-error" : undefined}
              className="mt-1"
            />
            <Label
              htmlFor="terms"
              className="text-sm leading-6 font-normal text-muted-foreground"
            >
              I accept the{" "}
              <Link
                href="/terms"
                className="font-medium text-foreground underline underline-offset-4 hover:text-red-700 dark:hover:text-red-400"
              >
                Platform Terms &amp; Donor Privacy Policy
              </Link>{" "}
              and confirm I am registering voluntarily as a blood donor.
            </Label>
          </div>
          <FieldError id="terms-error" message={errors.terms} />
        </motion.div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/60 dark:text-red-200"
          >
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4.5 shrink-0" />
            <p>{formError}</p>
          </div>
        )}

        {success && (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-sm text-teal-900 dark:border-teal-900 dark:bg-teal-950/60 dark:text-teal-100"
          >
            <CircleCheck aria-hidden="true" className="mt-0.5 size-4.5 shrink-0" />
            <p>Account created successfully. Redirecting to sign in…</p>
          </div>
        )}

        <motion.div variants={itemVariants}>
          <Button
            type="submit"
            disabled={isBusy || success}
            aria-busy={isBusy}
            className="h-12 w-full rounded-xl text-base"
          >
            {isBusy ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : null}
            {submitLabel}
            {!isBusy && <ArrowRight aria-hidden="true" />}
          </Button>
        </motion.div>
      </form>

      <motion.p
        variants={itemVariants}
        className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground"
      >
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-foreground underline-offset-4 transition-colors hover:text-red-700 hover:underline dark:hover:text-red-400"
        >
          Sign In
        </Link>
      </motion.p>
    </motion.div>
  );
}
