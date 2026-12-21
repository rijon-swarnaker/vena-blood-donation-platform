"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react";
import { LayoutDashboard, LogOut, Menu, X } from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { Button, buttonVariants } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import {
  signOutUser,
  UserAvatar,
  UserMenu,
} from "@/components/shared/UserMenu";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Find Donors", href: "/search-donors" },
  { label: "Donation Requests", href: "/donation-requests" },
  { label: "Funding", href: "/funding" },
  { label: "About Us", href: "/about" },
] as const;

const mobileMenuVariants: Variants = {
  hidden: { height: 0, opacity: 0 },
  show: {
    height: "auto",
    opacity: 1,
    transition: { duration: 0.28, ease: "easeOut", staggerChildren: 0.055, delayChildren: 0.08 },
  },
  exit: {
    height: 0,
    opacity: 0,
    transition: { duration: 0.2, ease: "easeIn" },
  },
};

const mobileListVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } },
  exit: { transition: { staggerChildren: 0.03, staggerDirection: -1 } },
};

const mobileItemVariants: Variants = {
  hidden: { opacity: 0, x: -16 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: 0.25, ease: "easeOut" },
  },
  exit: { opacity: 0, x: -8, transition: { duration: 0.12 } },
};

function isActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  href,
  label,
  active,
  mobile = false,
}: {
  href: string;
  label: string;
  active: boolean;
  mobile?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "font-medium transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        mobile
          ? "flex min-h-11 items-center rounded-md px-3 text-base text-muted-foreground"
          : "relative rounded-md px-3 py-2 text-sm text-muted-foreground",
        active &&
          (mobile
            ? "bg-muted text-foreground"
            : "bg-muted text-foreground after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-red-700"),
      )}
    >
      {label}
    </Link>
  );
}

export default function NavBerPage() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session, isPending: isSessionPending } = useSession();
  const currentUser = session?.user;
  const currentRole =
    currentUser?.role === "admin" || currentUser?.role === "volunteer"
      ? currentUser.role
      : "donor";
  // Signed-in users land on their role-based funding page inside the dashboard.
  const fundingHref = currentUser ? `/dashboard/${currentRole}/funding` : "/funding";
  const reduceMotion = useReducedMotion();
  const headerRef = React.useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = React.useState(false);

  // Close the mobile menu on Escape, outside click, or resize up to desktop.
  React.useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    const onPointerDown = (event: MouseEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setMenuOpen(false);
      }
    };
    const desktopQuery = window.matchMedia("(min-width: 1024px)");
    const onDesktopChange = (event: MediaQueryListEvent) => {
      if (event.matches) setMenuOpen(false);
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    desktopQuery.addEventListener("change", onDesktopChange);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      desktopQuery.removeEventListener("change", onDesktopChange);
    };
  }, [menuOpen]);

  // Close the mobile menu whenever the route changes (render-phase
  // adjustment recommended by React instead of an effect).
  const [prevPathname, setPrevPathname] = React.useState(pathname);
  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setMenuOpen(false);
  }

  const handleMobileSignOut = async () => {
    await signOutUser();
    setMenuOpen(false);
    router.push("/");
    router.refresh();
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 border-b border-border bg-background/90 backdrop-blur"
    >
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-3 px-4 sm:gap-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          aria-label="Vena Donor Network — home"
          className="flex shrink-0 items-center rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {/* White backing keeps the navy logo legible on the dark-mode navbar. */}
          <span className="flex items-center rounded-lg bg-white px-2 py-1 shadow-sm ring-1 ring-border dark:ring-white/20">
            <Image
              src="/images/web-site-logo.png.png"
              alt="Vena Donor Network logo"
              width={313}
              height={104}
              priority
              className="h-8 w-auto sm:h-9"
            />
          </span>
        </Link>

        <nav
          aria-label="Primary"
          className="hidden flex-1 items-center justify-center gap-1 lg:flex"
        >
          {NAV_LINKS.map((link) => {
            const href = link.href === "/funding" ? fundingHref : link.href;
            return (
              <NavLink
                key={link.href}
                {...link}
                href={href}
                active={isActive(pathname, href)}
              />
            );
          })}
        </nav>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2 lg:ml-0">
          <ThemeToggle />
          {isSessionPending ? (
            <span
              aria-hidden="true"
              className="hidden h-9 w-36 animate-pulse rounded-lg bg-muted sm:block"
            />
          ) : currentUser ? (
            <>
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "lg" }),
                  "hidden md:inline-flex",
                )}
              >
                Dashboard
              </Link>
              <UserMenu user={currentUser} />
            </>
          ) : (
            <>
              <Link
                href="/login"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "lg" }),
                  "hidden sm:inline-flex",
                )}
              >
                Login
              </Link>
              <Link
                href="/register"
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "hidden md:inline-flex",
                )}
              >
                Become a Donor
              </Link>
            </>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-lg"
            className="transition-transform active:scale-90 lg:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={menuOpen ? "close" : "open"}
                className="flex items-center justify-center"
                initial={reduceMotion ? false : { opacity: 0, rotate: -45, scale: 0.7 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={reduceMotion ? undefined : { opacity: 0, rotate: 45, scale: 0.7 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                {menuOpen ? (
                  <X aria-hidden="true" />
                ) : (
                  <Menu aria-hidden="true" />
                )}
              </motion.span>
            </AnimatePresence>
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {menuOpen && (
          <motion.div
            id="mobile-nav-menu"
            variants={mobileMenuVariants}
            initial={reduceMotion ? false : "hidden"}
            animate="show"
            exit={reduceMotion ? undefined : "exit"}
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-border bg-background shadow-xl lg:hidden"
          >
            <motion.nav
              aria-label="Mobile"
              variants={mobileListVariants}
              className="mx-auto flex w-full max-w-7xl flex-col gap-1 px-4 py-3 sm:px-6"
            >
              {NAV_LINKS.map((link) => {
                const href = link.href === "/funding" ? fundingHref : link.href;
                return (
                  <motion.div key={link.href} variants={mobileItemVariants}>
                    <NavLink
                      {...link}
                      href={href}
                      mobile
                      active={isActive(pathname, href)}
                    />
                  </motion.div>
                );
              })}
              <motion.div
                variants={mobileItemVariants}
                className="mt-3 border-t border-border pt-4 pb-1"
              >
                {currentUser ? (
                  <>
                    <div className="mb-3 flex items-center gap-3 px-1">
                      <UserAvatar user={currentUser} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {currentUser.name ?? "Donor"}
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {currentUser.email}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <Link
                        href="/dashboard"
                        className={cn(
                          buttonVariants({ variant: "default", size: "lg" }),
                          "w-full transition-transform active:scale-95",
                        )}
                      >
                        <LayoutDashboard aria-hidden="true" />
                        Dashboard
                      </Link>
                      <Button
                        type="button"
                        variant="outline"
                        size="lg"
                        onClick={handleMobileSignOut}
                        className="w-full transition-transform active:scale-95"
                      >
                        <LogOut aria-hidden="true" />
                        Sign Out
                      </Button>
                    </div>
                  </>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <Link
                      href="/login"
                      className={cn(
                        buttonVariants({ variant: "outline", size: "lg" }),
                        "w-full transition-transform active:scale-95",
                      )}
                    >
                      Login
                    </Link>
                    <Link
                      href="/register"
                      className={cn(
                        buttonVariants({ variant: "default", size: "lg" }),
                        "w-full transition-transform active:scale-95",
                      )}
                    >
                      Become a Donor
                    </Link>
                  </div>
                )}
              </motion.div>
            </motion.nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
