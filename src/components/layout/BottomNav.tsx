"use client";

import { ClipboardList, LayoutGrid, Plus, ShieldCheck, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CurrentUserSummary } from "@/types/database";

export interface BottomNavProps {
  user: CurrentUserSummary | null;
}

/**
 * Mobile bottom navigation bar (< 768px) from docs/UX_FLOW.md section 3.
 * Uses disabled items for Phase 2–7 routes so Phase 1 never has dead 404 links.
 */
export function BottomNav({ user }: BottomNavProps) {
  const pathname = usePathname();
  const showRoleTab = user?.role === "hod" || user?.role === "admin";
  const gridCols =
    user?.role === "admin"
      ? "grid-cols-5"
      : showRoleTab
        ? "grid-cols-4"
        : "grid-cols-3";

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] pb-[env(safe-area-inset-bottom)] shadow-[var(--shadow-md)] md:hidden"
    >
      <div
        className={`mx-auto grid h-[var(--bottom-nav-height)] max-w-[var(--container-max)] items-center gap-1 px-2 ${gridCols}`}
      >
        <Link
          href="/"
          aria-current={pathname === "/" ? "page" : undefined}
          className={`flex min-h-[var(--tap-min)] flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-[var(--radius-md)] px-2 text-[var(--text-xs)] font-semibold ${
            pathname === "/"
              ? "bg-[var(--brand-soft)] text-[var(--brand-ink)]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <LayoutGrid className="h-5 w-5" aria-hidden="true" />
          <span>Board</span>
        </Link>

        <Link
          href="/report"
          aria-current={pathname === "/report" ? "page" : undefined}
          className={`flex min-h-[var(--tap-min)] flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-[var(--radius-md)] px-2 text-[var(--text-xs)] font-semibold ${
            pathname === "/report"
              ? "bg-[var(--brand-hover)] text-[var(--text-inverse)]"
              : "bg-[var(--brand)] text-[var(--text-inverse)]"
          }`}
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>Report</span>
        </Link>

        <Link
          href="/my"
          aria-current={pathname === "/my" ? "page" : undefined}
          className={`flex min-h-[var(--tap-min)] flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-[var(--radius-md)] px-2 text-[var(--text-xs)] font-semibold ${
            pathname === "/my"
              ? "bg-[var(--brand-soft)] text-[var(--brand-ink)]"
              : "text-[var(--text-muted)]"
          }`}
        >
          <User className="h-5 w-5" aria-hidden="true" />
          <span>My</span>
        </Link>

        {(user?.role === "hod" || user?.role === "admin") && (
          <Link
            href="/hod"
            aria-current={pathname === "/hod" ? "page" : undefined}
            className={`flex min-h-[var(--tap-min)] flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-[var(--radius-md)] px-2 text-[var(--text-xs)] font-semibold ${
              pathname === "/hod"
                ? "bg-[var(--brand-soft)] text-[var(--brand-ink)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            <ClipboardList className="h-5 w-5" aria-hidden="true" />
            <span>HOD</span>
          </Link>
        )}

        {user?.role === "admin" && (
          <Link
            href="/admin"
            aria-current={pathname === "/admin" ? "page" : undefined}
            className={`flex min-h-[var(--tap-min)] flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-[var(--radius-md)] px-1 text-[var(--text-xs)] font-semibold ${
              pathname === "/admin"
                ? "bg-[var(--brand-soft)] text-[var(--brand-ink)]"
                : "text-[var(--text-muted)]"
            }`}
          >
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <span>Admin</span>
          </Link>
        )}
      </div>
    </nav>
  );
}
