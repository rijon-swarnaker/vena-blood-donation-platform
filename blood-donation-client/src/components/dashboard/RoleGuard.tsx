"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { useSession } from "@/lib/auth-client";
import { isUserRole, type UserRole } from "@/components/dashboard/dashboard-nav";

/**
 * Route-level role gate for dashboard pages. Renders `children` only when
 * the signed-in user's role is in `allowed`; otherwise redirects to the
 * dashboard overview (the shell already handles unauthenticated users).
 */
export function RoleGuard({
  allowed,
  children,
}: {
  allowed: readonly UserRole[];
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { data: session, isPending } = useSession();
  const role: UserRole = isUserRole(session?.user?.role)
    ? session.user.role
    : "donor";
  const allowedRoles = allowed.join(",");
  const isAllowed = allowed.includes(role);

  React.useEffect(() => {
    if (!isPending && session?.user && !isAllowed) {
      router.replace(`/dashboard/${role}`);
    }
  }, [isPending, session, isAllowed, router, role]);

  if (isPending || !session?.user || !isAllowed) {
    return (
      <div
        role="status"
        className="flex items-center justify-center gap-3 py-16 text-muted-foreground"
        data-allowed-roles={allowedRoles}
      >
        <Loader2 aria-hidden="true" className="size-6 animate-spin" />
        <p className="text-sm">Loading…</p>
      </div>
    );
  }

  return children;
}
