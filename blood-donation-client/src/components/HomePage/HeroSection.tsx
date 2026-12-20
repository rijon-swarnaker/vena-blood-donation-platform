"use client";

import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  Building2,
  Check,
  Clock,
  HeartPulse,
  Search,
  ShieldCheck,
} from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

const lineVariants: Variants = {
  hidden: { opacity: 0, y: 32 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: "easeOut" },
  },
};

const TRUST_ITEMS = [
  { label: "ID-Verified Donors", Icon: ShieldCheck, iconClassName: "text-teal-600 dark:text-teal-400" },
  { label: "24/7 Dispatch", Icon: Clock, iconClassName: "text-foreground" },
  { label: "140+ Partner Clinics", Icon: Building2, iconClassName: "text-red-600 dark:text-red-400" },
] as const;

export default function HeroSectionPage() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-background via-background to-slate-100 dark:to-slate-900/60">
      {/* Decorative background blobs (theme-aware) */}
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[8%] size-72 rounded-full bg-red-600/10 blur-3xl dark:bg-red-500/10"
        animate={reduceMotion ? undefined : { y: [0, 24, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[4%] size-64 rounded-full bg-teal-500/10 blur-3xl dark:bg-teal-400/10"
        animate={reduceMotion ? undefined : { y: [0, -20, 0] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
      />

      <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
        {/* Copy */}
        <motion.div
          variants={containerVariants}
          initial={reduceMotion ? false : "hidden"}
          animate="show"
          className="flex flex-col items-start"
        >
          <motion.span
            variants={fadeUpVariants}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-4 py-1.5 text-sm font-medium text-foreground shadow-sm"
          >
            <span className="relative flex size-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
              <span className="relative inline-flex size-2 rounded-full bg-red-600" />
            </span>
            Every Drop Creates Hope
          </motion.span>

          <h1 className="mt-6 text-4xl leading-[1.05] font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl xl:text-[4.25rem]">
            <motion.span variants={lineVariants} className="block">
              Your One Donation
            </motion.span>
            <motion.span variants={lineVariants} className="block">
              Can{" "}
              <span className="text-red-700 dark:text-red-500">
                Save a Life.
              </span>
            </motion.span>
          </h1>

          <motion.p
            variants={fadeUpVariants}
            className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg"
          >
            Connect directly with verified blood donors, coordinate urgent
            hospital requests in real time, and get instant medical
            eligibility guidance from our AI assistant.
          </motion.p>

          <motion.div
            variants={fadeUpVariants}
            className="mt-8 flex w-full flex-col gap-4 sm:w-auto sm:flex-row"
          >
            <motion.div
              whileHover={reduceMotion ? undefined : { scale: 1.03 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              className="w-full sm:w-auto"
            >
              <Link
                href="/search-donors"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-12 w-full rounded-xl px-6 text-base shadow-lg shadow-slate-900/10 dark:shadow-black/40",
                )}
              >
                <Search aria-hidden="true" className="size-5" />
                Find a Blood Donor
              </Link>
            </motion.div>
            <motion.div
              whileHover={reduceMotion ? undefined : { scale: 1.03 }}
              whileTap={reduceMotion ? undefined : { scale: 0.97 }}
              className="w-full sm:w-auto"
            >
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-12 w-full rounded-xl bg-card px-6 text-base hover:bg-muted",
                )}
              >
                <HeartPulse
                  aria-hidden="true"
                  className="size-5 text-red-600 dark:text-red-400"
                />
                Become a Donor
              </Link>
            </motion.div>
          </motion.div>

          <motion.ul
            variants={fadeUpVariants}
            className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-border pt-6"
            aria-label="Trust highlights"
          >
            {TRUST_ITEMS.map(({ label, Icon, iconClassName }) => (
              <li
                key={label}
                className="flex items-center gap-2 text-sm font-medium text-foreground"
              >
                <Icon aria-hidden="true" className={cn("size-5", iconClassName)} />
                {label}
              </li>
            ))}
          </motion.ul>
        </motion.div>

        {/* Visual */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 32, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, delay: 0.25, ease: "easeOut" }}
          className="relative mx-auto w-full max-w-xl lg:max-w-none"
        >
          <motion.div
            aria-hidden="true"
            className="absolute -inset-6 rounded-[3rem] bg-gradient-to-tr from-red-600/15 via-transparent to-teal-500/15 blur-2xl"
            animate={reduceMotion ? undefined : { opacity: [0.6, 1, 0.6] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            animate={reduceMotion ? undefined : { y: [0, -10, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="relative rounded-[2rem] bg-[#0a1930] p-2.5 shadow-2xl shadow-slate-900/25 ring-1 ring-slate-900/10 dark:ring-white/10"
          >
            <div className="relative overflow-hidden rounded-[1.5rem]">
              <Image
                src="/images/HeroSection-img.png"
                alt="A glossy red blood drop surrounded by orbiting network rings"
                width={1200}
                height={896}
                priority
                sizes="(max-width: 1023px) 100vw, 560px"
                className="aspect-[4/3] w-full object-cover"
              />

              <motion.span
                initial={reduceMotion ? false : { opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.5, delay: 0.8, ease: "easeOut" }}
                className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-slate-950/70 px-3.5 py-1.5 font-mono text-xs font-medium tracking-wide text-white backdrop-blur sm:top-5 sm:left-5 sm:text-sm"
              >
                <span className="size-2 animate-pulse rounded-full bg-teal-400" />
                Live Network · 142 Active
              </motion.span>

              <motion.div
                initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 1, ease: "easeOut" }}
                className="absolute inset-x-4 bottom-4 sm:inset-x-5 sm:bottom-5"
              >
                <div className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-xl sm:gap-4 sm:p-4 dark:bg-slate-900">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-sm font-bold text-red-700 dark:bg-red-950 dark:text-red-400">
                    O-
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
                      Donor Match Confirmed
                    </span>
                    <span className="block truncate text-xs text-slate-500 sm:text-sm dark:text-slate-400">
                      St. Jude Regional · 2.4 km away
                    </span>
                  </span>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-teal-100 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                    <Check aria-hidden="true" className="size-3.5" />
                    Verified
                  </span>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
