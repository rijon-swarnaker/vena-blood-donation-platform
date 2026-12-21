import type { ReactNode } from "react";

import { RootShell } from "@/components/shared/RootShell";

/**
 * Root layout for auth pages only (login, register) — deliberately bare:
 * no navbar, no footer. Public pages use the `(public)` root layout instead.
 */
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <RootShell>
      <div className="flex min-h-dvh flex-col">{children}</div>
    </RootShell>
  );
}
