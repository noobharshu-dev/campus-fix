"use client";

import { BellOff, Check, CheckCheck, ExternalLink } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { formatLocalDate } from "@/lib/utils/dates";
import type { NotificationItem } from "@/types/database";

export interface NotificationListProps {
  notifications: NotificationItem[];
  unreadCount: number;
  onMarkRead: (id: string) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
  markingId: string | null;
  markingAll: boolean;
  onItemNavigate?: () => void;
  compact?: boolean;
}

/**
 * Reusable accessible notifications list.
 * Indicates unread state with dot + tinted background + text label (never color alone).
 */
export function NotificationList({
  notifications,
  unreadCount,
  onMarkRead,
  onMarkAllRead,
  markingId,
  markingAll,
  onItemNavigate,
  compact = false,
}: NotificationListProps) {
  if (notifications.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center text-[var(--text-muted)]">
        <BellOff className="h-6 w-6 text-[var(--brand)]" aria-hidden="true" />
        <p className="text-[var(--text-sm)] font-medium">No notifications yet</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {unreadCount > 0 && (
        <div className="flex items-center justify-between gap-2 px-1">
          <span className="text-[var(--text-xs)] font-semibold text-[var(--text-muted)]">
            <span className="font-mono-num">{unreadCount}</span> unread
          </span>
          <Button
            variant="ghost"
            size="sm"
            disabled={markingAll}
            onClick={() => void onMarkAllRead()}
          >
            <CheckCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{markingAll ? "Marking..." : "Mark all read"}</span>
          </Button>
        </div>
      )}

      <ul className="flex flex-col gap-2">
        {notifications.map((item) => {
          const isUnread = !item.read;
          return (
            <li
              key={item.id}
              className={`flex flex-col gap-2 rounded-[var(--radius-md)] px-3 py-2.5 ${
                isUnread
                  ? "bg-[var(--brand-soft)] text-[var(--text)]"
                  : "bg-[var(--surface-subtle)] text-[var(--text)]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <p className={compact ? "text-[var(--text-xs)]" : "text-[var(--text-sm)]"}>
                  {isUnread && (
                    <span className="me-1.5 inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--brand)] px-1.5 py-0.5 text-[0.6875rem] font-bold text-[var(--text-inverse)]">
                      Unread
                    </span>
                  )}
                  <span>{item.message}</span>
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono-num text-[var(--text-xs)] text-[var(--text-muted)]">
                  {formatLocalDate(item.createdAt)}
                </span>

                <div className="flex items-center gap-2">
                  {item.issueId && (
                    <Link
                      href={`/issue/${item.issueId}`}
                      onClick={onItemNavigate}
                      className="inline-flex items-center gap-1 text-[var(--text-xs)] font-semibold text-[var(--brand)] underline underline-offset-2"
                    >
                      <span>View</span>
                      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </Link>
                  )}

                  {isUnread && (
                    <button
                      type="button"
                      disabled={markingId === item.id || markingAll}
                      onClick={() => void onMarkRead(item.id)}
                      className="inline-flex min-h-8 items-center gap-1 whitespace-nowrap rounded-[var(--radius-sm)] bg-[var(--surface)] px-2.5 py-1 text-[var(--text-xs)] font-semibold text-[var(--text)] shadow-[var(--shadow-sm)] hover:bg-[var(--surface-strong)] disabled:opacity-60"
                    >
                      <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>{markingId === item.id ? "Saving..." : "Mark read"}</span>
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
