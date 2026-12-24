"use client";

import { Bell, LogIn, LogOut, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { NotificationBell } from "@/components/features/notifications/NotificationBell";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { signOut } from "@/lib/api/auth";
import type { CurrentUserSummary } from "@/types/database";

export interface TopHeaderProps {
  user: CurrentUserSummary | null;
}

/**
 * Shared top navigation bar (mobile slim header + full desktop nav).
 * Phase 1 keeps Report, My, HOD, Admin marked as coming in later phases to avoid 404s.
 */
export function TopHeader({ user }: TopHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await signOut();
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 shadow-[var(--shadow-sm)] backdrop-blur-sm">
      <div className="mx-auto flex h-[var(--header-height)] max-w-[var(--container-max)] items-center justify-between gap-2 px-4 md:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="whitespace-nowrap font-display text-[1.125rem] font-bold tracking-tight text-[var(--brand)]"
          >
            CampusFix
          </Link>

          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 md:flex"
          >
            <Link
              href="/"
              aria-current={pathname === "/" ? "page" : undefined}
              className={`whitespace-nowrap rounded-[var(--radius-md)] px-3 py-2 text-[var(--text-sm)] font-semibold ${
                pathname === "/"
                  ? "bg-[var(--brand-soft)] text-[var(--brand-ink)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
              }`}
            >
              Board
            </Link>
            <Link
              href="/my"
              aria-current={pathname === "/my" ? "page" : undefined}
              className={`whitespace-nowrap rounded-[var(--radius-md)] px-3 py-2 text-[var(--text-sm)] font-semibold ${
                pathname === "/my"
                  ? "bg-[var(--brand-soft)] text-[var(--brand-ink)]"
                  : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
              }`}
            >
              My reports
            </Link>
            {(user?.role === "hod" || user?.role === "admin") && (
              <Link
                href="/hod"
                aria-current={pathname === "/hod" ? "page" : undefined}
                className={`whitespace-nowrap rounded-[var(--radius-md)] px-3 py-2 text-[var(--text-sm)] font-semibold ${
                  pathname === "/hod"
                    ? "bg-[var(--brand-soft)] text-[var(--brand-ink)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                }`}
              >
                HOD queue
              </Link>
            )}
            {user?.role === "admin" && (
              <Link
                href="/admin"
                aria-current={pathname === "/admin" ? "page" : undefined}
                className={`whitespace-nowrap rounded-[var(--radius-md)] px-3 py-2 text-[var(--text-sm)] font-semibold ${
                  pathname === "/admin"
                    ? "bg-[var(--brand-soft)] text-[var(--brand-ink)]"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
                }`}
              >
                Admin
              </Link>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/report"
            className="hidden min-h-10 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--brand)] px-3.5 text-[var(--text-sm)] font-semibold text-[var(--text-inverse)] shadow-[var(--shadow-brand)] hover:bg-[var(--brand-hover)] active:bg-[var(--brand-active)] md:inline-flex"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Report issue</span>
          </Link>

          <ThemeToggle />

          {user ? (
            <NotificationBell userId={user.id} />
          ) : (
            <button
              type="button"
              disabled
              aria-label="Log in to view notifications"
              title="Log in to view notifications"
              className="inline-flex min-h-[var(--tap-min)] min-w-[var(--tap-min)] cursor-not-allowed items-center justify-center rounded-[var(--radius-md)] text-[var(--text-muted)] opacity-65"
            >
              <Bell className="h-5 w-5" aria-hidden="true" />
            </button>
          )}

          {user ? (
            <button
              type="button"
              onClick={handleSignOut}
              disabled={signingOut}
              className="inline-flex min-h-[var(--tap-min)] items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-3 text-[var(--text-sm)] font-semibold text-[var(--text)] hover:bg-[var(--surface-strong)] disabled:opacity-60"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{signingOut ? "Logging out..." : "Log out"}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-[var(--tap-min)] items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--brand)] px-3.5 text-[var(--text-sm)] font-semibold text-[var(--text-inverse)] shadow-[var(--shadow-brand)] hover:bg-[var(--brand-hover)]"
            >
              <LogIn className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Log in</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
