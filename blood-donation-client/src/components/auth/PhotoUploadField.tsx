"use client";

import * as React from "react";
import Image from "next/image";
import { Upload, User, X } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface PhotoUploadFieldProps {
  file: File | null;
  previewUrl: string | null;
  onFileChange: (file: File | null) => void;
  error?: string;
  disabled?: boolean;
}

/** Reusable profile-photo picker with live preview (uploaded to ImgBB on submit). */
export function PhotoUploadField({
  file,
  previewUrl,
  onFileChange,
  error,
  disabled = false,
}: PhotoUploadFieldProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null;
    onFileChange(picked);
    // Allow re-picking the same file after removal.
    event.target.value = "";
  };

  const handleRemove = () => {
    onFileChange(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-border bg-muted/40 p-4 dark:bg-muted/20">
        <span className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-background">
          {previewUrl ? (
            <Image
              src={previewUrl}
              alt="Profile photo preview"
              width={96}
              height={96}
              unoptimized
              className="size-full object-cover"
            />
          ) : (
            <User aria-hidden="true" className="size-5 text-muted-foreground" />
          )}
        </span>

        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            Profile photo{" "}
            <span className="font-normal text-muted-foreground">(optional)</span>
          </p>
          {file ? (
            <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="max-w-44 truncate sm:max-w-64">{file.name}</span>
              <button
                type="button"
                onClick={handleRemove}
                disabled={disabled}
                aria-label="Remove photo"
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              JPG or PNG up to 2 MB for clinic verification.
            </p>
          )}
        </div>

        <div className="shrink-0">
          <input
            ref={inputRef}
            id="profile-photo"
            type="file"
            accept="image/png,image/jpeg"
            onChange={handleChange}
            disabled={disabled}
            aria-describedby={error ? "profile-photo-error" : undefined}
            aria-invalid={error ? true : undefined}
            className="sr-only"
          />
          <Label
            htmlFor="profile-photo"
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "h-9 cursor-pointer bg-background px-3.5",
              disabled && "pointer-events-none opacity-50",
            )}
          >
            <Upload aria-hidden="true" />
            {file ? "Replace" : "Upload Photo"}
          </Label>
        </div>
      </div>

      {error ? (
        <p id="profile-photo-error" role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
