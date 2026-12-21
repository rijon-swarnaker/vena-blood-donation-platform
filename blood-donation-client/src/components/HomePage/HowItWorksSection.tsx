"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  FilePlus2,
  HeartHandshake,
  UserSearch,
  type LucideIcon,
} from "lucide-react";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.14, delayChildren: 0.08 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" } },
};

const STEPS: {
  Icon: LucideIcon;
  iconClasses: string;
  title: string;
  text: string;
}[] = [
  {
    Icon: UserSearch,
    iconClasses: "bg-[#0a1930] text-white dark:bg-white dark:text-slate-900",
    title: "Find a Donor",
    text: "Filter verified, eligible donors by blood group, district, and upazila with real-time availability status.",
  },
  {
    Icon: FilePlus2,
    iconClasses: "bg-red-600 text-white dark:bg-red-600 dark:text-white",
    title: "Create a Donation Request",
    text: "Publish hospital details, required units, and schedule windows so compatible donors can confirm immediately.",
  },
  {
    Icon: HeartHandshake,
    iconClasses: "bg-teal-600 text-white dark:bg-teal-600 dark:text-white",
    title: "Save a Life",
    text: "Complete the donation at a partner clinic, confirm the handoff transparently, and track your community impact.",
  },
];

export default function HowItWorksSectionPage() {
  const reduceMotion = useReducedMotion();

  return (
    <section aria-labelledby="how-it-works-heading" className="bg-background">
      <motion.div
        variants={containerVariants}
        initial={reduceMotion ? false : "hidden"}
        whileInView="show"
        viewport={{ once: true, margin: "-80px" }}
        className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
      >
        <motion.div variants={fadeUpVariants} className="max-w-2xl">
          <h2
            id="how-it-works-heading"
            className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl"
          >
            Three calm steps from search to recovery
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Designed to remove panic from urgent blood coordination with
            clear verification at every stage.
          </p>
        </motion.div>

        <div className="relative mt-10">
          <div
            aria-hidden="true"
            className="absolute top-6 right-[16%] left-[16%] hidden border-t-2 border-dashed border-border lg:block"
          />
          <div className="relative grid gap-5 md:grid-cols-3">
            {STEPS.map((step) => (
              <motion.article
                key={step.title}
                variants={fadeUpVariants}
                whileHover={reduceMotion ? undefined : { y: -4 }}
                className="rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md sm:p-7"
              >
                <span
                  className={`flex size-12 items-center justify-center rounded-2xl ${step.iconClasses}`}
                >
                  <step.Icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-5 text-lg font-bold tracking-tight text-foreground">
                  {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.text}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </motion.div>
    </section>
  );
}
