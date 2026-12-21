"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Loader2, Menu } from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import {
  DashboardSidebar,
  SidebarContent,
} from "@/components/dashboard/DashboardSidebar";
import {
  isUserRole,
  ROLE_SUBTITLES,
  type UserRole,
} from "@/components/dashboard/dashboard-nav";

/**
 * Session gate + responsive shell for the dashboard root layout.
 * Unauthenticated/b blocked users never see dashboard content.
 */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const user = session?.user;
  const role: UserRole = isUserRole(user?.role) ? user.role : "donor";
  const isBlocked =
    user != null &&
    typeof user === "object" &&
    "status" in user &&
    (user as { status?: unknown }).status === "blocked";

  // No session (or blocked account): bounce to sign-in. Own-profile access
  // for blocked users is decided by the profile page itself later.
  React.useEffect(() => {
    if (!isPending && (!user || isBlocked)) {
      router.replace("/login");
    }
  }, [isPending, user, isBlocked, router]);

  // Drawer affordances: Escape to close, lock body scroll while open.
  React.useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  if (isPending || !user || isBlocked) {
    return (
      <div
        role="status"
        className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-[#081a30] text-white"
      >
        <Loader2 aria-hidden="true" className="size-8 animate-spin" />
        <p className="text-sm text-slate-300">Loading dashboard…</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh bg-slate-100 dark:bg-slate-950">
      <DashboardSidebar user={user} role={role} />

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.button
              type="button"
              aria-label="Close dashboard menu"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/60"
            />
            <motion.aside
              initial={{ x: -288 }}
              animate={{ x: 0 }}
              exit={{ x: -288 }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="absolute inset-y-0 left-0 w-72 bg-[#081a30] text-white shadow-2xl"
            >
              <SidebarContent
                user={user}
                role={role}
                onNavigate={() => setDrawerOpen(false)}
                onClose={() => setDrawerOpen(false)}
              />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-40 flex h-16 items-center gap-3 bg-[#081a30] px-4 text-white lg:hidden">
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open dashboard menu"
            aria-expanded={drawerOpen}
            className="text-white hover:bg-white/10 hover:text-white"
          >
            <Menu aria-hidden="true" />
          </Button>
          <span className="flex items-center gap-2.5">
            <span className="relative block size-8 shrink-0 overflow-hidden rounded-[8px] ring-1 ring-white/15">
              <Image
                src="/images/web-site-logo.png.png"
                alt=""
                width={313}
                height={104}
                className="absolute top-0 left-0 h-8 w-auto max-w-none"
              />
            </span>
            <span className="leading-tight">
              <span className="block text-sm font-bold tracking-tight">Vena</span>
              <span className="block text-[10px] text-slate-400">
                {ROLE_SUBTITLES[role]}
              </span>
            </span>
          </span>
          <span className="ml-auto">
            <ThemeToggle />
          </span>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
