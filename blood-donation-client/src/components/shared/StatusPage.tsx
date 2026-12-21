"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import {
  SearchX,
  ShieldAlert,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface StatusPageAction {
  label: string;
  href?: string;
  onClick?: () => void;
}

/** Icon keys resolved inside this client component (server pages cannot pass components as props). */
export type StatusPageIcon = "search-x" | "shield-alert" | "triangle-alert";

const STATUS_ICONS: Record<StatusPageIcon, LucideIcon> = {
  "search-x": SearchX,
  "shield-alert": ShieldAlert,
  "triangle-alert": TriangleAlert,
};

interface StatusPageProps {
  code?: string;
  icon: StatusPageIcon;
  iconClasses?: string;
  title: string;
  description: string;
  primaryAction: StatusPageAction;
  secondaryAction?: StatusPageAction;
}

/** Shared centered layout for unauthorized (403), not-found (404), and error pages. */
export function StatusPage({
  code,
  icon,
  iconClasses = "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400",
  title,
  description,
  primaryAction,
  secondaryAction,
}: StatusPageProps) {
  const reduceMotion = useReducedMotion();
  const Icon = STATUS_ICONS[icon];

  const renderAction = (action: StatusPageAction, isPrimary: boolean) => {
    const classes = cn(
      buttonVariants({ variant: isPrimary ? "default" : "outline", size: "lg" }),
      "h-11 rounded-xl px-5",
      isPrimary &&
        "bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500",
    );

    if (action.href) {
      return (
        <Link key={action.label} href={action.href} className={classes}>
          {action.label}
        </Link>
      );
    }
    return (
      <Button
        key={action.label}
        type="button"
        onClick={action.onClick}
        variant={isPrimary ? "default" : "outline"}
        size="lg"
        className={cn(
          "h-11 rounded-xl px-5",
          isPrimary &&
            "bg-red-600 text-white hover:bg-red-700 dark:bg-red-600 dark:hover:bg-red-500",
        )}
      >
        {action.label}
      </Button>
    );
  };

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16 sm:py-24">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="w-full max-w-md text-center"
      >
        <span
          className={cn(
            "mx-auto flex size-16 items-center justify-center rounded-full",
            iconClasses,
          )}
        >
          <Icon aria-hidden="true" className="size-8" />
        </span>

        {code && (
          <p className="mt-5 text-sm font-bold tracking-[0.3em] text-red-600 uppercase dark:text-red-400">
            {code}
          </p>
        )}
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
          {description}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {renderAction(primaryAction, true)}
          {secondaryAction && renderAction(secondaryAction, false)}
        </div>
      </motion.div>
    </main>
  );
}
