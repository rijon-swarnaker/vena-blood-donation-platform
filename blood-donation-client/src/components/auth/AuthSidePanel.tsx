"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  ArrowLeft,
  CalendarClock,
  HeartPulse,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.1 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: "easeOut" } },
};

export interface AuthSidePanelBullet {
  /** Icon key resolved inside this client component (server pages cannot pass components as props). */
  icon: "shield" | "calendar" | "heart";
  text: string;
}

const BULLET_ICONS: Record<AuthSidePanelBullet["icon"], LucideIcon> = {
  shield: ShieldCheck,
  calendar: CalendarClock,
  heart: HeartPulse,
};

export interface AuthSidePanelStat {
  value: string;
  label: string;
  accent?: boolean;
}

interface AuthSidePanelProps {
  heading: React.ReactNode;
  description: string;
  imageSrc: string;
  imageAlt: string;
  bullets: readonly AuthSidePanelBullet[];
  footerLeft?: string;
  footerRight?: string;
  /** Text for the top-right back link (defaults to "Home"). */
  backLabel?: string;
  /** Optional pill badge overlaid on the image (e.g. login's "Verified Network Active"). */
  imageBadge?: string;
  /** Optional stat row under the bullets; replaces the single-line footer when provided. */
  stats?: readonly AuthSidePanelStat[];
}

/** Navy side panel for auth pages (register/login), hidden below `lg`. */
export function AuthSidePanel({
  heading,
  description,
  imageSrc,
  imageAlt,
  bullets,
  footerLeft = "140+ Partner Clinics",
  footerRight = "24/7 Dispatch",
  backLabel = "Home",
  imageBadge,
  stats,
}: AuthSidePanelProps) {
  const reduceMotion = useReducedMotion();

  return (
    <aside className="relative hidden overflow-hidden bg-[#081a30] text-white lg:flex lg:flex-col">
      {/* Ambient glows matching the reference artwork */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -left-32 size-80 rounded-full bg-red-600/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -bottom-32 size-80 rounded-full bg-teal-500/15 blur-3xl"
      />

      <div className="relative flex items-center justify-between px-10 pt-8 xl:px-12">
        <Link
          href="/"
          aria-label="Vena Donor Network — home"
          className="inline-flex items-center gap-3 rounded-lg focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
        >
          <span className="relative block size-10 shrink-0 overflow-hidden rounded-[10px] ring-1 ring-white/15">
            <Image
              src="/images/web-site-logo.png.png"
              alt=""
              width={313}
              height={104}
              className="absolute top-0 left-0 h-10 w-auto max-w-none"
            />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold tracking-tight">Vena</span>
            <span className="block text-[11px] text-slate-300">Donor Network</span>
          </span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-slate-200 transition-colors hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {backLabel}
        </Link>
      </div>

      <motion.div
        variants={containerVariants}
        initial={reduceMotion ? false : "hidden"}
        animate="show"
        className="relative flex flex-1 flex-col justify-center px-10 py-12 xl:px-12"
      >
        <motion.h2
          variants={fadeUpVariants}
          className="text-4xl leading-[1.1] font-bold tracking-tight xl:text-5xl"
        >
          {heading}
        </motion.h2>

        <motion.p
          variants={fadeUpVariants}
          className="mt-4 max-w-md text-base leading-relaxed text-slate-300"
        >
          {description}
        </motion.p>

        <motion.div variants={fadeUpVariants} className="mt-8">
          <motion.div
            animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10"
          >
            <Image
              src={imageSrc}
              alt={imageAlt}
              fill
              sizes="(min-width: 1024px) 42vw, 100vw"
              priority
              className="object-cover"
            />
            {imageBadge && (
              <span className="absolute top-4 left-4 inline-flex items-center gap-2 rounded-full bg-slate-950/60 px-3 py-1 font-mono text-[11px] font-medium tracking-wide text-white backdrop-blur">
                <span className="size-1.5 animate-pulse rounded-full bg-teal-300" />
                {imageBadge}
              </span>
            )}
          </motion.div>
        </motion.div>

        {bullets.length > 0 && (
          <motion.ul variants={fadeUpVariants} className="mt-8 space-y-3">
            {bullets.map(({ icon, text }) => {
              const Icon = BULLET_ICONS[icon];
              return (
                <li key={text} className="flex items-center gap-3 text-sm text-slate-200">
                  <Icon aria-hidden="true" className="size-4.5 shrink-0 text-teal-300" />
                  {text}
                </li>
              );
            })}
          </motion.ul>
        )}

        {stats && (
          <motion.dl
            variants={fadeUpVariants}
            className="mt-10 grid grid-cols-2 gap-6 border-t border-white/10 pt-6"
          >
            {stats.map((stat) => (
              <div key={stat.label} className="flex flex-col">
                <dt className="order-2 mt-1 block text-xs text-slate-400">
                  {stat.label}
                </dt>
                <dd
                  className={`order-1 text-2xl font-bold tracking-tight tabular-nums ${stat.accent ? "text-teal-300" : "text-white"}`}
                >
                  {stat.value}
                </dd>
              </div>
            ))}
          </motion.dl>
        )}
      </motion.div>

      {!stats && (
        <div className="relative mx-10 flex items-center justify-between border-t border-white/10 py-5 text-xs xl:mx-12">
          <span className="text-slate-300">{footerLeft}</span>
          <span className="font-medium text-teal-300">{footerRight}</span>
        </div>
      )}
    </aside>
  );
}
