"use client";

import * as React from "react";
import { motion, useReducedMotion, type Variants } from "motion/react";
import {
  Droplet,
  Lock,
  Mail,
  MapPin,
  Navigation,
  Pencil,
  ShieldCheck,
  User,
} from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/components/shared/UserMenu";
import {
  isUserRole,
  ROLE_LABELS,
  type UserRole,
} from "@/components/dashboard/dashboard-nav";
import { cn } from "@/lib/utils";
import { EditProfile } from "./EditProfile";

const containerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.05 } },
};

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

const slideInVariants: Variants = {
  hidden: { opacity: 0, x: -24 },
  show: { opacity: 1, x: 0, transition: { duration: 0.55, ease: "easeOut" } },
};

function ReadonlyField({
  label,
  icon: Icon,
  iconClassName,
  value,
  labelRight,
  helper,
}: {
  label: string;
  icon: React.ElementType;
  iconClassName?: string;
  value: string;
  labelRight?: React.ReactNode;
  helper?: string;
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <dt className="text-sm font-medium text-foreground">{label}</dt>
        {labelRight}
      </div>
      <dd className="flex h-11 items-center gap-2.5 overflow-hidden rounded-xl border border-border bg-muted/40 px-3.5 text-sm text-foreground">
        <Icon
          aria-hidden="true"
          className={cn("size-4 shrink-0 text-muted-foreground", iconClassName)}
        />
        <span className="truncate" title={value}>
          {value}
        </span>
      </dd>
      {helper && <p className="mt-1.5 text-xs text-muted-foreground">{helper}</p>}
    </div>
  );
}

export function MyProfile() {
  const reduceMotion = useReducedMotion();
  const { data: session, isPending, refetch } = useSession();
  const user = session?.user;
  const [isEditing, setIsEditing] = React.useState(false);

  const role: UserRole = isUserRole(user?.role) ? user.role : "donor";
  const roleLabel = ROLE_LABELS[role];
  const fullName = user?.name?.trim() || "Donor";
  const email = user?.email ?? "—";
  const bloodGroup = user?.bloodGroup?.trim() || "—";
  const district = user?.district?.trim() || "—";
  const upazila = user?.upazila?.trim() || "—";
  const locationSummary =
    district !== "—" || upazila !== "—"
      ? [district, upazila].filter((part) => part !== "—").join(", ")
      : "—";

  if (isPending || !user) {
    return (
      <div role="status" aria-label="Loading profile" className="space-y-6">
        <div className="h-9 w-48 animate-pulse rounded-lg bg-muted" />
        <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
          <div className="h-96 animate-pulse rounded-3xl bg-muted" />
          <div className="h-96 animate-pulse rounded-3xl bg-muted" />
        </div>
      </div>
    );
  }

  return (
    <motion.div
      variants={containerVariants}
      initial={reduceMotion ? false : "hidden"}
      animate="show"
    >
      <motion.div
        variants={fadeUpVariants}
        className="flex flex-wrap items-start justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            My Profile
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
            View and update your personal identity, blood group, and location
            details on the Vena network.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-sm">
          <Lock aria-hidden="true" className="size-3.5" />
          Read-only view
        </span>
      </motion.div>

      <motion.hr variants={fadeUpVariants} className="my-6 border-border" />

      <div className="grid items-start gap-6 lg:grid-cols-[380px_1fr]">
        {/* Summary card */}
        <motion.section
          variants={slideInVariants}
          aria-label="Profile summary"
          className="overflow-hidden rounded-3xl border border-border bg-card shadow-sm"
        >
          <div className="relative h-28 bg-[#0a1930]">
            <svg
              aria-hidden="true"
              viewBox="0 0 400 80"
              preserveAspectRatio="none"
              className="absolute inset-0 h-full w-full text-white/20"
            >
              <polyline
                points="0,52 110,52 135,52 150,20 168,72 182,44 195,52 400,52"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            <div className="absolute -bottom-12 left-1/2 -translate-x-1/2">
              <Avatar className="size-24 ring-4 ring-card">
                {user.image ? (
                  <AvatarImage src={user.image} alt={fullName} />
                ) : null}
                <AvatarFallback className="bg-primary text-2xl font-bold text-primary-foreground">
                  {getInitials(user)}
                </AvatarFallback>
              </Avatar>
            </div>
          </div>

          <div className="px-6 pt-16 pb-6 text-center">
            <h2 className="truncate text-xl font-bold tracking-tight text-foreground">
              {fullName}
            </h2>
            <p className="mt-1 truncate text-sm text-muted-foreground" title={email}>
              {email}
            </p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-teal-100 px-3 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
              <ShieldCheck aria-hidden="true" className="size-3.5" />
              {roleLabel}
            </span>

            <dl className="mt-6 grid grid-cols-2 gap-3 text-left">
              <div className="rounded-2xl border border-border bg-muted/40 p-3.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  Blood Group
                </dt>
                <dd className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <Droplet
                    aria-hidden="true"
                    className="size-4 shrink-0 text-red-600 dark:text-red-400"
                  />
                  {bloodGroup}
                </dd>
              </div>
              <div className="rounded-2xl border border-border bg-muted/40 p-3.5">
                <dt className="text-xs font-medium text-muted-foreground">
                  Location
                </dt>
                <dd
                  className="mt-1.5 truncate text-sm font-semibold text-foreground"
                  title={locationSummary}
                >
                  {locationSummary}
                </dd>
              </div>
            </dl>
          </div>
        </motion.section>

        {/* Details card / edit form */}
        {isEditing ? (
          <EditProfile
            user={{
              name: fullName,
              email,
              image: user.image,
              bloodGroup: user.bloodGroup,
              district: user.district,
              upazila: user.upazila,
            }}
            onCancel={() => setIsEditing(false)}
            onSaved={async () => {
              await refetch();
              setIsEditing(false);
            }}
          />
        ) : (
        <motion.section
          variants={fadeUpVariants}
          aria-label="Profile information"
          className="rounded-3xl border border-border bg-card p-5 shadow-sm sm:p-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-foreground">
                Profile Information
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Your verified {roleLabel.toLowerCase()} profile details. Click
                Edit Profile to make changes.
              </p>
            </div>
            <Button
              type="button"
              onClick={() => setIsEditing(true)}
              className="h-10 rounded-lg px-4"
            >
              <Pencil aria-hidden="true" />
              Edit Profile
            </Button>
          </div>

          <hr className="my-6 border-border" />

          <dl className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <ReadonlyField label="Full Name" icon={User} value={fullName} />
              <ReadonlyField
                label="Email Address"
                icon={Mail}
                value={email}
                labelRight={
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                    <Lock aria-hidden="true" className="size-3" />
                    Read-only
                  </span>
                }
                helper="Email cannot be modified for account security."
              />
            </div>

            <div>
              <dt className="mb-2 text-sm font-medium text-foreground">
                Profile Avatar
              </dt>
              <dd className="flex items-center gap-3.5 rounded-xl border border-border bg-muted/40 p-3.5">
                <Avatar className="size-11 shrink-0">
                  {user.image ? (
                    <AvatarImage src={user.image} alt="" />
                  ) : null}
                  <AvatarFallback className="bg-primary text-sm font-semibold text-primary-foreground">
                    {getInitials(user)}
                  </AvatarFallback>
                </Avatar>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-foreground">
                    {user.image ? "Verified profile photo" : "No profile photo"}
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {role === "donor"
                      ? "Displayed on your donor card and requests"
                      : "Displayed across the Vena network"}
                  </span>
                </span>
              </dd>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <ReadonlyField
                label="Blood Group"
                icon={Droplet}
                iconClassName="text-red-600 dark:text-red-400"
                value={bloodGroup}
              />
              <ReadonlyField
                label="District"
                icon={MapPin}
                value={district}
              />
            </div>

            <ReadonlyField label="Upazila" icon={Navigation} value={upazila} />
          </dl>
        </motion.section>
        )}
      </div>
    </motion.div>
  );
}
