"use client";

import * as React from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  autoComplete?: string;
  error?: string;
  disabled?: boolean;
  showStrength?: boolean;
  /** Show a lock icon inside the field (used on the login form). */
  withLockIcon?: boolean;
}

function passwordStrength(password: string): 0 | 1 | 2 | 3 {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12 || (/[a-z]/.test(password) && /[A-Z]/.test(password) && /\d/.test(password))) {
    score += 1;
  }
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password) && password.length >= 8) {
    score += 1;
  }
  return Math.min(score, 3) as 0 | 1 | 2 | 3;
}

const STRENGTH_LABELS = ["Min 8 chars", "Weak", "Fair", "Strong"] as const;
const STRENGTH_BAR_CLASSES = [
  "bg-red-500",
  "bg-red-500",
  "bg-amber-500",
  "bg-teal-500",
] as const;

/** Reusable password input with show/hide toggle and optional strength meter. */
export function PasswordField({
  id,
  label,
  value,
  onChange,
  placeholder,
  required = false,
  autoComplete,
  error,
  disabled = false,
  showStrength = false,
  withLockIcon = false,
}: PasswordFieldProps) {
  const [visible, setVisible] = React.useState(false);
  const strength = passwordStrength(value);

  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm font-medium">
        {label}
        {required && (
          <>
            <span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">
              *
            </span>
            <span className="sr-only">(required)</span>
          </>
        )}
      </Label>

      <div className="relative">
        {withLockIcon && (
          <Lock
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
        )}
        <Input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={cn("h-11 pr-11", withLockIcon && "pl-10")}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          className="absolute top-1/2 right-1 size-9 -translate-y-1/2 text-muted-foreground hover:text-foreground"
        >
          {visible ? (
            <EyeOff aria-hidden="true" className="size-4.5" />
          ) : (
            <Eye aria-hidden="true" className="size-4.5" />
          )}
        </Button>
      </div>

      {showStrength && (
        <div className="flex items-center gap-3" aria-live="polite">
          <div className="flex flex-1 gap-1.5" aria-hidden="true">
            {[1, 2, 3].map((bar) => (
              <span
                key={bar}
                className={cn(
                  "h-1.5 flex-1 rounded-full bg-muted transition-colors duration-300",
                  value.length > 0 && bar <= strength && STRENGTH_BAR_CLASSES[strength],
                )}
              />
            ))}
          </div>
          <span className="text-xs text-muted-foreground">
            {value.length === 0 ? STRENGTH_LABELS[0] : STRENGTH_LABELS[strength]}
          </span>
        </div>
      )}

      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : null}
    </div>
  );
}
