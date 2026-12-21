"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, LogOut, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { signOutUser, UserAvatar, type SessionUserLike } from "@/components/shared/UserMenu";
import {
  ROLE_LABELS,
  ROLE_NAV_ITEMS,
  ROLE_SUBTITLES,
  type UserRole,
} from "@/components/dashboard/dashboard-nav";
import { cn } from "@/lib/utils";

function isNavItemActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  // Role-home entries (/dashboard/donor, /admin, /volunteer) match exactly;
  // sub-pages also activate their own item, not the overview above them.
  if (/^\/dashboard\/(donor|volunteer|admin)$/.test(href)) {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface SidebarContentProps {
  user: SessionUserLike;
  role: UserRole;
  onNavigate?: () => void;
  onClose?: () => void;
}

export function SidebarContent({ user, role, onNavigate, onClose }: SidebarContentProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOutUser();
      router.push("/login");
      router.refresh();
    } catch {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 pt-6">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          aria-label="Vena dashboard — overview"
          className="flex items-center gap-3 rounded-lg focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
        >
          <span className="relative block size-9 shrink-0 overflow-hidden rounded-[9px] ring-1 ring-white/15">
            <Image
              src="/images/web-site-logo.png.png"
              alt=""
              width={313}
              height={104}
              className="absolute top-0 left-0 h-9 w-auto max-w-none"
            />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-bold tracking-tight">Vena</span>
            <span className="block text-[11px] text-slate-400">
              {ROLE_SUBTITLES[role]}
            </span>
          </span>
        </Link>
        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={onClose}
            aria-label="Close dashboard menu"
            className="ml-auto text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>

      {/* Current user */}
      <div className="mx-4 mt-6 flex items-center gap-3 rounded-2xl bg-white/5 p-3 ring-1 ring-white/10">
        <UserAvatar user={user} size="lg" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold">{user.name ?? "Donor"}</p>
          <p className="truncate text-xs text-slate-400">{ROLE_LABELS[role]}</p>
        </div>
      </div>

      {/* Role-based navigation */}
      <nav aria-label={`${ROLE_LABELS[role]} dashboard`} className="mt-6 flex-1 space-y-1 overflow-y-auto px-4">
        {ROLE_NAV_ITEMS[role].map(({ label, href, Icon }) => {
          const active = isNavItemActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none",
                active
                  ? "bg-white/10 font-medium text-white"
                  : "text-slate-300 hover:bg-white/5 hover:text-white",
              )}
            >
              <Icon aria-hidden="true" className="size-4.5 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Bottom actions */}
      <div className="space-y-1 px-4 pt-4 pb-6">
        <div className="flex items-center justify-between px-2 pb-2">
          <span className="text-sm text-slate-300">Theme</span>
          <ThemeToggle />
        </div>
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
        >
          <ArrowLeft aria-hidden="true" className="size-4.5 shrink-0" />
          Back to Website
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          disabled={isSigningOut}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-300 transition-colors hover:bg-white/5 hover:text-white focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none disabled:opacity-50"
        >
          <LogOut aria-hidden="true" className="size-4.5 shrink-0" />
          {isSigningOut ? "Logging out…" : "Logout"}
        </button>
      </div>
    </div>
  );
}

/** Fixed navy sidebar for `lg` screens and up. */
export function DashboardSidebar({
  user,
  role,
}: {
  user: SessionUserLike;
  role: UserRole;
}) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-72 shrink-0 bg-[#081a30] text-white lg:block">
      <SidebarContent user={user} role={role} />
    </aside>
  );
}
