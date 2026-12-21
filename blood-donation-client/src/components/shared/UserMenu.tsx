"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, User } from "lucide-react";

import { authClient } from "@/lib/auth-client";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export interface SessionUserLike {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  role?: string | null;
}

function getRoleProfileHref(user: SessionUserLike) {
  const role =
    user.role === "admin" || user.role === "volunteer" ? user.role : "donor";
  return `/dashboard/${role}/profile`;
}

/** Signs the current user out via Better Auth. */
export async function signOutUser() {
  await authClient.signOut();
}

export function getInitials(user: SessionUserLike) {
  const source = user.name?.trim() || user.email?.trim() || "";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (parts[0]?.slice(0, 2) || "?").toUpperCase();
}

/** User avatar with ImgBB image / initials fallback. Reused by the navbar and menus. */
export function UserAvatar({
  user,
  size = "default",
  className,
}: {
  user: SessionUserLike;
  size?: "sm" | "default" | "lg";
  className?: string;
}) {
  return (
    <Avatar size={size} className={className}>
      {user.image ? (
        <AvatarImage src={user.image} alt={user.name ?? "User avatar"} />
      ) : null}
      <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
        {getInitials(user)}
      </AvatarFallback>
    </Avatar>
  );
}

interface UserMenuProps {
  user: SessionUserLike;
  /** Destination of the "My Profile" dropdown item. */
  profileHref?: string;
  className?: string;
}

/**
 * Avatar button + dropdown (name/email header, My Profile, Sign Out).
 * Reusable anywhere a signed-in user is shown (navbar, dashboard shell, …).
 */
export function UserMenu({
  user,
  profileHref = getRoleProfileHref(user),
  className,
}: UserMenuProps) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const handleSignOut = async () => {
    if (isSigningOut) return;
    setIsSigningOut(true);
    try {
      await signOutUser();
      router.push("/");
      router.refresh();
    } catch {
      setIsSigningOut(false);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Account menu"
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full transition-transform outline-none hover:scale-105 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-95",
          className,
        )}
      >
        <UserAvatar user={user} size="lg" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-64 p-1.5">
        <div className="flex items-center gap-3 px-2 py-2">
          <UserAvatar user={user} size="lg" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">
              {user.name ?? "Donor"}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
        </div>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          render={<Link href={profileHref} />}
          className="cursor-pointer px-2 py-2"
        >
          <User aria-hidden="true" />
          My Profile
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem
          variant="destructive"
          disabled={isSigningOut}
          onClick={handleSignOut}
          className="cursor-pointer px-2 py-2"
        >
          <LogOut aria-hidden="true" />
          {isSigningOut ? "Signing out…" : "Sign Out"}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
