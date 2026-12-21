import {
  CirclePlus,
  Droplet,
  Droplets,
  LayoutDashboard,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";

export const USER_ROLES = ["donor", "volunteer", "admin"] as const;

export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return (
    typeof value === "string" &&
    (USER_ROLES as readonly string[]).includes(value)
  );
}

export const ROLE_LABELS: Record<UserRole, string> = {
  donor: "Donor",
  volunteer: "Volunteer",
  admin: "Administrator",
};

export const ROLE_SUBTITLES: Record<UserRole, string> = {
  donor: "Donor Portal",
  volunteer: "Volunteer Portal",
  admin: "Admin Portal",
};

export interface DashboardNavItem {
  label: string;
  href: string;
  Icon: LucideIcon;
}

/** Sidebar items per role. URLs are role-prefixed: /dashboard/<role>/… */
export const ROLE_NAV_ITEMS: Record<UserRole, readonly DashboardNavItem[]> = {
  donor: [
    { label: "Dashboard Overview", href: "/dashboard/donor", Icon: LayoutDashboard },
    { label: "My Profile", href: "/dashboard/donor/profile", Icon: UserRound },
    {
      label: "Create Donation Request",
      href: "/dashboard/donor/create-donation-request",
      Icon: CirclePlus,
    },
    {
      label: "My Donation Requests",
      href: "/dashboard/donor/my-donation-requests",
      Icon: Droplets,
    },
    { label: "Funding", href: "/dashboard/donor/funding", Icon: Droplets },
  ],
  volunteer: [
    { label: "Dashboard Overview", href: "/dashboard/volunteer", Icon: LayoutDashboard },
    { label: "My Profile", href: "/dashboard/volunteer/profile", Icon: UserRound },
    {
      label: "All Blood Donation Requests",
      href: "/dashboard/volunteer/all-blood-donation-request",
      Icon: Droplet,
    },
    { label: "Funding", href: "/dashboard/volunteer/funding", Icon: Droplets },
  ],
  admin: [
    { label: "Dashboard Overview", href: "/dashboard/admin", Icon: LayoutDashboard },
    { label: "My Profile", href: "/dashboard/admin/profile", Icon: UserRound },
    
    { label: "All Users", href: "/dashboard/admin/all-users", Icon: Users },
    {
      label: "All Blood Donation Requests",
      href: "/dashboard/admin/all-blood-donation-request",
      Icon: Droplet,
    },
    { label: "Funding", href: "/dashboard/admin/funding", Icon: Droplets },
  ],
};
