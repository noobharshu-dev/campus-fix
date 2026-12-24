import type { ReactNode } from "react";
import { BottomNav } from "@/components/layout/BottomNav";
import { Footer } from "@/components/layout/Footer";
import { TopHeader } from "@/components/layout/TopHeader";
import type { CurrentUserSummary } from "@/types/database";

export interface AppShellProps {
  user: CurrentUserSummary | null;
  children: ReactNode;
}

/**
 * Shared navigation shell matching docs/UX_FLOW.md section 3.
 */
export function AppShell({ user, children }: AppShellProps) {
  return (
    <div className="flex min-h-[100svh] flex-col">
      <TopHeader user={user} />
      <main className="flex-1">{children}</main>
      <Footer />
      <BottomNav user={user} />
    </div>
  );
}
