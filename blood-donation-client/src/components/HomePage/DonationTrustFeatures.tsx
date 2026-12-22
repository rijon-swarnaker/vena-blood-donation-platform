"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  ArrowLeftRight,
  Crosshair,
  Globe,
  Lock,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

import { cn } from "@/lib/utils";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" } },
};

const FEATURES: {
  Icon: LucideIcon;
  iconClasses: string;
  title: string;
  text: string;
}[] = [
  {
    Icon: ArrowLeftRight,
    iconClasses: "bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-400",
    title: "Transparent donation process",
    text: "Real-time status updates from request creation to hospital confirmation keep families and volunteers aligned.",
  },
  {
    Icon: Globe,
    iconClasses: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300",
    title: "Community-driven impact",
    text: "Volunteers, local clinics, and financial contributors work together in one coordinated regional network.",
  },
  {
    Icon: Lock,
    iconClasses: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
    title: "Secure platform",
    text: "Contact details remain masked until a donor explicitly confirms a match, protecting personal privacy.",
  },
];

export default function DonationTrustFeaturesSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="trust-features-heading"
      className="bg-slate-100 dark:bg-slate-900/60"
    >
      <motion.div
        variants={containerVariants}
        initial={reduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
        className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
      >
        <motion.div variants={fadeUpVariants} className="max-w-3xl">
          <h2
            id="trust-features-heading"
            className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
          >
            Built for clinical trust and human speed
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Five foundational safeguards that make every donor connection
            reliable.
          </p>
        </motion.div>

        <div className="mt-10 grid gap-5 lg:grid-cols-5">
          {/* Featured dark card */}
          <motion.article
            variants={fadeUpVariants}
            whileHover={reduceMotion ? undefined : { y: -4 }}
            className="relative overflow-hidden rounded-3xl bg-[#0a1930] p-7 text-white shadow-lg shadow-slate-900/20 sm:p-8 lg:col-span-3"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 right-[10%] size-56 rounded-full bg-red-700/25 blur-3xl"
            />
            <span className="relative flex size-12 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20">
              <ShieldCheck aria-hidden="true" className="size-6" />
            </span>
            <h3 className="relative mt-5 text-xl font-bold tracking-tight">
              Verified donor information
            </h3>
            <p className="relative mt-2 max-w-md text-sm leading-relaxed text-slate-300">
              Every donor profile undergoes identity verification, blood
              group confirmation, and automated 56-day cooldown tracking
              before appearing in search results.
            </p>
          </motion.article>

          <motion.article
            variants={fadeUpVariants}
            whileHover={reduceMotion ? undefined : { y: -4 }}
            className="rounded-3xl border border-border bg-card p-7 shadow-sm transition-shadow hover:shadow-md lg:col-span-2"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400">
              <Crosshair aria-hidden="true" className="size-6" />
            </span>
            <h3 className="mt-5 text-xl font-bold tracking-tight text-foreground">
              Easy donor discovery
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Hyper-local district and upazila matching surfaces compatible
              donors within minutes rather than hours of phone calls.
            </p>
          </motion.article>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((feature) => (
            <motion.article
              key={feature.title}
              variants={fadeUpVariants}
              whileHover={reduceMotion ? undefined : { y: -4 }}
              className="rounded-3xl border border-border bg-card p-7 shadow-sm transition-shadow hover:shadow-md"
            >
              <span
                className={cn(
                  "flex size-11 items-center justify-center rounded-full",
                  feature.iconClasses,
                )}
              >
                <feature.Icon aria-hidden="true" className="size-5.5" />
              </span>
              <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground">
                {feature.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {feature.text}
              </p>
            </motion.article>
          ))}
        </div>
      </motion.div>
    </section>
  );
}
