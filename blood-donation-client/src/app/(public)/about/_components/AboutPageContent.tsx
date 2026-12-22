"use client";

import Link from "next/link";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  ChevronRight,
  ClipboardList,
  Eye,
  HandCoins,
  Heart,
  Lock,
  Mail,
  MapPin,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Target,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" } },
};

const VALUES: {
  Icon: LucideIcon;
  iconClasses: string;
  title: string;
  text: string;
}[] = [
  {
    Icon: ShieldCheck,
    iconClasses: "bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-400",
    title: "Verified & Trusted",
    text: "Every donor registers with blood group, district, and upazila — and contact details are only shared after a match is confirmed.",
  },
  {
    Icon: Lock,
    iconClasses: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300",
    title: "Privacy First",
    text: "Privacy-first contact masking protects donors and patients, revealing only approved public information before confirmation.",
  },
  {
    Icon: HandCoins,
    iconClasses: "bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400",
    title: "Transparent Funding",
    text: "Community contributions are recorded openly, so every gift — and its impact — can be seen by the whole network.",
  },
  {
    Icon: Heart,
    iconClasses: "bg-rose-50 text-rose-600 dark:bg-rose-950 dark:text-rose-400",
    title: "Community Care",
    text: "Donors track their requests, volunteers keep statuses updated, and admins keep the network safe — everyone has a role.",
  },
];

const ROLES: {
  Icon: LucideIcon;
  iconClasses: string;
  title: string;
  text: string;
}[] = [
  {
    Icon: UserRound,
    iconClasses: "bg-red-600 text-white",
    title: "Donors",
    text: "Register once, publish blood requests, and confirm donations when you are the right match.",
  },
  {
    Icon: ClipboardList,
    iconClasses: "bg-slate-900 text-white dark:bg-white dark:text-slate-900",
    title: "Volunteers",
    text: "Coordinate active requests across hospitals and keep every status accurate and up to date.",
  },
  {
    Icon: ShieldCheck,
    iconClasses: "bg-teal-600 text-white",
    title: "Administrators",
    text: "Manage users and roles, oversee requests and funding, and keep the whole network safe.",
  },
];

export function AboutPageContent() {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
    >
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-r from-[#081a30] via-[#0a1930] to-[#2a0f1e] text-white">
        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-[10%] size-80 rounded-full bg-red-700/25 blur-3xl"
          animate={reduceMotion ? undefined : { opacity: [0.7, 1, 0.7] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 600 120"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 bottom-0 h-24 w-[420px] text-white/10"
        >
          <polyline
            points="0,70 200,70 240,70 265,25 295,100 315,55 330,70 600,70"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          />
        </svg>

        <div className="relative mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <motion.nav
            variants={fadeUpVariants}
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-400"
          >
            <Link href="/" className="transition-colors hover:text-white">
              Home
            </Link>
            <ChevronRight aria-hidden="true" className="size-3.5" />
            <span aria-current="page" className="font-medium text-white">
              About Us
            </span>
          </motion.nav>

          <motion.h1
            variants={fadeUpVariants}
            className="mt-5 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl"
          >
            About{" "}
            <span className="bg-gradient-to-r from-red-300 via-rose-400 to-red-500 bg-clip-text text-transparent">
              Vena Donor Network
            </span>
          </motion.h1>
          <motion.p
            variants={fadeUpVariants}
            className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg"
          >
            Connecting verified blood donors, hospitals, volunteers, and
            clinical coordinators with clarity and care — so no patient has
            to wait alone for blood.
          </motion.p>
        </div>
      </section>

      {/* Story + mission/vision */}
      <section className="mx-auto grid w-full max-w-7xl items-start gap-6 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[1.5fr_1fr] lg:px-8">
        <motion.div variants={fadeUpVariants}>
          <p className="text-xs font-bold tracking-[0.2em] text-red-600 uppercase dark:text-red-400">
            Our Story
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground">
            Blood finds a way — when people are connected
          </h2>
          <div className="mt-4 space-y-4 text-base leading-relaxed text-muted-foreground">
            <p>
              When someone urgently needs blood, the hardest moments are
              often spent searching: calling hospitals, asking around, and
              hoping a compatible donor can be found in time. The donors
              usually exist — what’s missing is a calm, organized way to
              reach them.
            </p>
            <p>
              Vena Donor Network was built to close that gap. Donors
              register once with their blood group and location, anyone
              active can publish a blood donation request, and exactly one
              confirmed donor is assigned to each request — tracked from
              pending, to in progress, to done, with volunteers and
              administrators keeping every step transparent.
            </p>
            <p>
              From privacy-first contact handling to community funding that
              supports cold-chain and screening, every part of Vena is
              designed around one idea:{" "}
              <span className="font-medium text-foreground">
                no one should face a blood emergency alone.
              </span>
            </p>
          </div>
        </motion.div>

        <div className="space-y-4">
          <motion.div
            variants={fadeUpVariants}
            className="rounded-3xl bg-[#0a1930] p-6 text-white shadow-lg shadow-slate-900/20 sm:p-7"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-red-600">
              <Target aria-hidden="true" className="size-5.5" />
            </span>
            <h3 className="mt-4 text-lg font-bold tracking-tight">Our Mission</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              To make every urgent blood request find a verified donor
              quickly, calmly, and transparently — wherever the patient is.
            </p>
          </motion.div>

          <motion.div
            variants={fadeUpVariants}
            className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-7"
          >
            <span className="flex size-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-400">
              <Eye aria-hidden="true" className="size-5.5" />
            </span>
            <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground">
              Our Vision
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              A community where no patient waits alone for blood — because
              donors, hospitals, and volunteers are always connected.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Values */}
      <section
        aria-labelledby="about-values-heading"
        className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:px-8"
      >
        <motion.div variants={fadeUpVariants} className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.2em] text-red-600 uppercase dark:text-red-400">
            What we stand for
          </p>
          <h2
            id="about-values-heading"
            className="mt-3 text-3xl font-bold tracking-tight text-foreground"
          >
            Built on trust, privacy, and community
          </h2>
        </motion.div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map((value) => (
            <motion.article
              key={value.title}
              variants={fadeUpVariants}
              whileHover={reduceMotion ? undefined : { y: -4 }}
              className="rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
            >
              <span
                className={cn(
                  "flex size-11 items-center justify-center rounded-full",
                  value.iconClasses,
                )}
              >
                <value.Icon aria-hidden="true" className="size-5.5" />
              </span>
              <h3 className="mt-4 text-base font-bold tracking-tight text-foreground">
                {value.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {value.text}
              </p>
            </motion.article>
          ))}
        </div>
      </section>

      {/* Roles */}
      <section
        aria-labelledby="about-roles-heading"
        className="bg-slate-100 dark:bg-slate-900/60"
      >
        <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <motion.div variants={fadeUpVariants} className="max-w-2xl">
            <p className="text-xs font-bold tracking-[0.2em] text-red-600 uppercase dark:text-red-400">
              One network, every role
            </p>
            <h2
              id="about-roles-heading"
              className="mt-3 text-3xl font-bold tracking-tight text-foreground"
            >
              Donors, volunteers, and admins — working as one
            </h2>
          </motion.div>

          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {ROLES.map((role) => (
              <motion.article
                key={role.title}
                variants={fadeUpVariants}
                whileHover={reduceMotion ? undefined : { y: -4 }}
                className="rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow hover:shadow-md"
              >
                <span
                  className={cn(
                    "flex size-12 items-center justify-center rounded-2xl",
                    role.iconClasses,
                  )}
                >
                  <role.Icon aria-hidden="true" className="size-6" />
                </span>
                <h3 className="mt-4 text-lg font-bold tracking-tight text-foreground">
                  {role.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {role.text}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      {/* Contact (static) */}
      <section
        aria-labelledby="about-contact-heading"
        className="mx-auto w-full max-w-7xl px-4 pb-14 sm:px-6 lg:px-8"
      >
        <motion.div variants={fadeUpVariants} className="max-w-2xl">
          <p className="text-xs font-bold tracking-[0.2em] text-red-600 uppercase dark:text-red-400">
            Get in touch
          </p>
          <h2
            id="about-contact-heading"
            className="mt-3 text-3xl font-bold tracking-tight text-foreground"
          >
            Contact us
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Questions about donating, volunteering, or a blood request?
            Reach out — our team reviews every message.
          </p>
        </motion.div>

        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_1.3fr]">
          <motion.div variants={fadeUpVariants} className="space-y-3">
            <a
              href="mailto:care@venanetwork.org"
              className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950 dark:text-red-400">
                <Mail aria-hidden="true" className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Email us
                </span>
                <span className="mt-0.5 block truncate text-sm font-semibold text-foreground">
                  care@venanetwork.org
                </span>
              </span>
            </a>

            <a
              href="tel:+8801700000000"
              className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-600 dark:bg-teal-950 dark:text-teal-400">
                <Phone aria-hidden="true" className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Call us
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-foreground tabular-nums">
                  +880&nbsp;&nbsp;1700-000000
                </span>
              </span>
            </a>

            <div className="flex items-center gap-4 rounded-3xl border border-border bg-card p-5 shadow-sm">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-300">
                <MapPin aria-hidden="true" className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Visit us
                </span>
                <span className="mt-0.5 block text-sm font-semibold text-foreground">
                  Dhanmondi, Dhaka 1209
                </span>
              </span>
            </div>
          </motion.div>

          <motion.form
            variants={fadeUpVariants}
            onSubmit={(event) => {
              event.preventDefault();
              toast.info(
                "This contact form isn't connected yet — please email us at care@venanetwork.org",
              );
            }}
            className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-7"
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="contact-name" className="text-sm font-medium">
                  Full Name
                </Label>
                <Input
                  id="contact-name"
                  type="text"
                  placeholder="Your name"
                  autoComplete="name"
                  className="h-11 rounded-xl"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-email" className="text-sm font-medium">
                  Email Address
                </Label>
                <Input
                  id="contact-email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="h-11 rounded-xl"
                />
              </div>
            </div>

            <div className="mt-5 space-y-2">
              <Label htmlFor="contact-message" className="text-sm font-medium">
                Message
              </Label>
              <Textarea
                id="contact-message"
                placeholder="How can we help?"
                rows={5}
                className="min-h-32 resize-y rounded-xl px-3.5 py-2.5"
              />
            </div>

            <Button
              type="submit"
              className="mt-6 h-11 w-full rounded-xl bg-red-600 px-6 text-white hover:bg-red-700 sm:w-auto dark:bg-red-600 dark:hover:bg-red-500"
            >
              <Send aria-hidden="true" className="size-4" />
              Send Message
            </Button>
          </motion.form>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <motion.div
          variants={fadeUpVariants}
          className="relative overflow-hidden rounded-[2rem] bg-[#0a1930] px-6 py-12 text-center text-white shadow-xl shadow-slate-900/20 sm:px-10"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 right-[15%] size-64 rounded-full bg-red-700/30 blur-3xl"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 600 80"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-1/2 h-16 w-[560px] max-w-none -translate-x-1/2 text-white/10"
          >
            <polyline
              points="0,45 210,45 240,45 260,12 285,68 305,32 320,45 600,45"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            />
          </svg>

          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
              Be the reason someone gets a second chance
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">
              One verified account connects you to patients near you — find a
              donor today, or join as a donor and be ready when it matters
              most.
            </p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link
                href="/search-donors"
                className={cn(
                  buttonVariants({ variant: "outline", size: "lg" }),
                  "h-12 w-full rounded-xl border-white/30 bg-white/10 px-6 text-white hover:bg-white/20 hover:text-white sm:w-auto",
                )}
              >
                <Search aria-hidden="true" className="size-4.5" />
                Find a Blood Donor
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ size: "lg" }),
                  "h-12 w-full rounded-xl bg-red-600 px-6 text-white hover:bg-red-700 sm:w-auto dark:bg-red-600 dark:hover:bg-red-500",
                )}
              >
                <Heart aria-hidden="true" className="size-4.5" />
                Become a Donor
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </motion.div>
  );
}
