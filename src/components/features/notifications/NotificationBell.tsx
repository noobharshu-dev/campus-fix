"use client";

import { Bell } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { NotificationList } from "@/components/features/notifications/NotificationList";
import { useNotifications } from "@/hooks/useNotifications";

export interface NotificationBellProps {
  userId: string;
}

/**
 * Live header notification bell powered by Supabase Realtime.
 * Shows unread badge and opens an accessible popover with mark-read controls.
 */
export function NotificationBell({ userId }: NotificationBellProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const {
    notifications,
    unreadCount,
    isLoading,
    markRead,
    markingId,
    markAllRead,
    markingAll,
  } = useNotifications(userId);

  useEffect(() => {
    if (!open) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const badgeText = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? `Notifications, ${unreadCount} unread`
            : "Notifications"
        }
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex min-h-[var(--tap-min)] min-w-[var(--tap-min)] items-center justify-center rounded-[var(--radius-md)] text-[var(--text)] hover:bg-[var(--surface-subtle)]"
      >
        <Bell className="h-5 w-5" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="font-mono-num absolute end-1 top-1 inline-flex min-w-5 items-center justify-center rounded-[var(--radius-pill)] bg-[var(--status-reopened-fg)] px-1 text-[0.6875rem] font-bold leading-5 text-white"
          >
            {badgeText}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="surface-card fixed inset-x-4 top-[calc(var(--header-height)+0.5rem)] z-40 flex max-h-[70svh] flex-col gap-3 overflow-y-auto p-3.5 shadow-[var(--shadow-md)] sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-2 sm:w-80"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-2">
            <h2 className="text-[var(--text-sm)] font-bold">Notifications</h2>
            <Link
              href="/my#notifications"
              onClick={() => setOpen(false)}
              className="text-[var(--text-xs)] font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              See all
            </Link>
          </div>

          {isLoading ? (
            <div className="h-24 w-full animate-pulse rounded-[var(--radius-md)] bg-[var(--surface-subtle)]" />
          ) : (
            <NotificationList
              notifications={notifications.slice(0, 8)}
              unreadCount={unreadCount}
              onMarkRead={markRead}
              onMarkAllRead={markAllRead}
              markingId={markingId}
              markingAll={markingAll}
              onItemNavigate={() => setOpen(false)}
              compact
            />
          )}
        </div>
      )}
    </div>
  );
}
