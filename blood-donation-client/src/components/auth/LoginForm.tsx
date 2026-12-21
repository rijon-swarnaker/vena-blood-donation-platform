"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ArrowRight, CircleAlert, Loader2, Mail } from "lucide-react";

import { authClient, useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PasswordField } from "@/components/auth/PasswordField";

type FieldErrors = Partial<Record<"email" | "password", string>>;

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
};

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduceMotion = useReducedMotion();
  const { data: session } = useSession();

  // Honor ?redirect=/path (set by protected pages) after sign-in; only
  // same-site absolute paths are accepted.
  const rawRedirect = searchParams.get("redirect");
  const redirectTarget =
    rawRedirect && rawRedirect.startsWith("/") && !rawRedirect.startsWith("//")
      ? rawRedirect
      : "/";

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [rememberMe, setRememberMe] = React.useState(false);
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Already signed in? Go straight to the redirect target (or home).
  React.useEffect(() => {
    if (session?.user) {
      router.replace(redirectTarget);
    }
  }, [session, router, redirectTarget]);

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};
    if (!email.trim()) next.email = "Email address is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = "Enter a valid email address.";
    }
    if (!password) next.password = "Password is required.";
    return next;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    const fieldErrors = validate();
    setErrors(fieldErrors);
    if (Object.keys(fieldErrors).length > 0) {
      document
        .getElementById(fieldErrors.email ? "email" : "password")
        ?.focus();
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim(),
        password,
        rememberMe,
        callbackURL: redirectTarget,
      });

      if (error) {
        setIsSubmitting(false);
        setFormError(
          error.message ??
            "Invalid email or password. Please try again.",
        );
        return;
      }

      router.push(redirectTarget);
      router.refresh();
    } catch {
      setIsSubmitting(false);
      setFormError("Unable to sign in right now. Please try again.");
    }
  };

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
      className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-xl shadow-slate-900/5 sm:p-8"
    >
      <motion.div variants={itemVariants}>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Welcome Back
        </h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Continue making a difference.
        </p>
      </motion.div>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <motion.div variants={itemVariants} className="space-y-2">
          <Label htmlFor="email" className="text-sm font-medium">
            Email address{" "}
            <span aria-hidden="true" className="ml-0.5 text-red-600 dark:text-red-400">
              *
            </span>
            <span className="sr-only">(required)</span>
          </Label>
          <div className="relative">
            <Mail
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setErrors((current) => ({ ...current, email: undefined }));
              }}
              placeholder="you@example.com"
              autoComplete="email"
              disabled={isSubmitting}
              aria-invalid={errors.email ? true : undefined}
              aria-describedby={errors.email ? "email-error" : undefined}
              className="h-11 pl-10"
            />
          </div>
          {errors.email ? (
            <p
              id="email-error"
              role="alert"
              className="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400"
            >
              <CircleAlert aria-hidden="true" className="size-3.5 shrink-0" />
              {errors.email}
            </p>
          ) : null}
        </motion.div>

        <motion.div variants={itemVariants}>
          <PasswordField
            id="password"
            label="Password"
            required
            value={password}
            onChange={(value) => {
              setPassword(value);
              setErrors((current) => ({ ...current, password: undefined }));
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
            error={errors.password}
            disabled={isSubmitting}
            withLockIcon
          />
        </motion.div>

        <motion.div
          variants={itemVariants}
          className="flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="rememberMe"
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked === true)}
              disabled={isSubmitting}
            />
            <Label
              htmlFor="rememberMe"
              className="text-sm font-normal text-muted-foreground"
            >
              Remember me
            </Label>
          </div>
          <Link
            href="/forgot-password"
            className="shrink-0 text-sm font-medium text-foreground underline-offset-4 transition-colors hover:text-red-700 hover:underline dark:hover:text-red-400"
          >
            Forgot password?
          </Link>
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

        <motion.div variants={itemVariants}>
          <Button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="h-12 w-full rounded-xl text-base"
          >
            {isSubmitting ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : null}
            {isSubmitting ? "Signing in." : "Sign In"}
            {!isSubmitting && <ArrowRight aria-hidden="true" />}
          </Button>
        </motion.div>
      </form>

      <motion.p
        variants={itemVariants}
        className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground"
      >
        New to Vena?{" "}
        <Link
          href="/register"
          className="font-semibold text-foreground underline-offset-4 transition-colors hover:text-red-700 hover:underline dark:hover:text-red-400"
        >
          Create Donor Account
        </Link>
      </motion.p>
    </motion.div>
  );
}
