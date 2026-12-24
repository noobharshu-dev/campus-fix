"use client";

import {
  BadgeCheck,
  Clock,
  ExternalLink,
  Inbox,
  MapPin,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { DeleteAccountSection } from "@/components/features/my/DeleteAccountSection";
import { NotificationList } from "@/components/features/notifications/NotificationList";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useNotifications } from "@/hooks/useNotifications";
import { formatDaysOpen, formatLocalDate } from "@/lib/utils/dates";
import { STATUS_META } from "@/lib/utils/status";
import type { MyReportItem, NotificationItem } from "@/types/database";

export interface MyPageClientProps {
  userId: string;
  initialReports: MyReportItem[];
  initialNotifications: NotificationItem[];
  reportsError: string | null;
}

/**
 * Displays the signed-in user's own reported issues and live notifications.
 */
export function MyPageClient({
  userId,
  initialReports,
  initialNotifications,
  reportsError,
}: MyPageClientProps) {
  const {
    notifications,
    unreadCount,
    markRead,
    markingId,
    markAllRead,
    markingAll,
  } = useNotifications(userId, initialNotifications);

  const waitingCount = initialReports.filter((r) => r.status === "done").length;

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-[var(--text-h1)] font-bold">My reports</h1>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            Track issues you filed and respond when a department marks one done.
          </p>
        </div>
        <Link
          href="/report"
          className="inline-flex min-h-[var(--tap-min)] w-fit items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] bg-[var(--brand)] px-4 py-2 text-[var(--text-sm)] font-semibold text-[var(--text-inverse)] shadow-[var(--shadow-brand)] hover:bg-[var(--brand-hover)]"
        >
          <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Report an issue</span>
        </Link>
      </div>

      {waitingCount > 0 && (
        <div
          role="status"
          className="rounded-[var(--radius-lg)] bg-[var(--brand-soft)] px-4 py-3 text-[var(--text-sm)] font-semibold text-[var(--brand-ink)]"
        >
          <span className="font-mono-num">{waitingCount}</span>{" "}
          {waitingCount === 1
            ? "issue is waiting for your confirmation."
            : "issues are waiting for your confirmation."}{" "}
          Open it below to confirm fixed or report still broken.
        </div>
      )}

      {/* Reports section */}
      <section id="reports" aria-label="Your submitted reports" className="flex flex-col gap-3">
        <h2 className="text-[var(--text-h2)] font-bold">
          Submitted issues{" "}
          <span className="font-mono-num text-[var(--text-sm)] font-medium text-[var(--text-muted)]">
            ({initialReports.length})
          </span>
        </h2>

        {reportsError ? (
          <p
            role="alert"
            className="rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-4 py-3 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
          >
            {reportsError}
          </p>
        ) : initialReports.length === 0 ? (
          <div className="surface-card flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <Inbox className="h-8 w-8 text-[var(--brand)]" aria-hidden="true" />
            <p className="text-[var(--text-h3)] font-bold">
              You have not filed any reports yet
            </p>
            <p className="max-w-md text-[var(--text-sm)] text-[var(--text-muted)]">
              When you report a broken fan, light, or tap, it will appear here so
              you can confirm when it gets fixed.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {initialReports.map((report) => {
              const meta = STATUS_META[report.status];
              const needsAction = report.status === "done";
              const locationText = [report.block, report.floor, report.room]
                .filter(Boolean)
                .join(" · ");

              return (
                <article
                  key={report.id}
                  className={`surface-card flex flex-col gap-3 p-4 sm:p-5 ${
                    needsAction ? "ring-2 ring-[var(--brand)]/50" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusBadge status={report.status} />
                    <span className="rounded-[var(--radius-pill)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-xs)] font-medium text-[var(--text-muted)]">
                      {report.department}
                    </span>
                  </div>

                  <div className="flex flex-col gap-1">
                    <h3 className="text-[var(--text-h3)] font-bold">
                      {report.category}
                    </h3>
                    {locationText && (
                      <p className="inline-flex items-start gap-1.5 text-[var(--text-sm)] text-[var(--text-muted)]">
                        <MapPin
                          className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]"
                          aria-hidden="true"
                        />
                        <span>{locationText}</span>
                      </p>
                    )}
                  </div>

                  {report.description && (
                    <p className="line-clamp-2 text-[var(--text-sm)] text-[var(--text)]">
                      {report.description}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-xs)] text-[var(--text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="font-mono-num">
                          {formatDaysOpen(report.daysOpen, meta.isClosed)}
                        </span>
                      </span>
                      <span className="font-mono-num">
                        {formatLocalDate(report.createdAt)}
                      </span>
                    </div>

                    <Link
                      href={`/issue/${report.id}`}
                      className={`inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] px-3.5 py-1.5 text-[var(--text-sm)] font-semibold ${
                        needsAction
                          ? "bg-[var(--brand)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)] hover:bg-[var(--brand-hover)]"
                          : "bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--surface-strong)]"
                      }`}
                    >
                      {needsAction ? (
                        <>
                          <BadgeCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Confirm or reopen</span>
                        </>
                      ) : (
                        <>
                          <span>View details</span>
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </>
                      )}
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Notifications section */}
      <section
        id="notifications"
        aria-label="Notifications"
        className="surface-card flex flex-col gap-3 p-4 sm:p-6"
      >
        <h2 className="text-[var(--text-h2)] font-bold">Notifications</h2>
        <NotificationList
          notifications={notifications}
          unreadCount={unreadCount}
          onMarkRead={markRead}
          onMarkAllRead={markAllRead}
          markingId={markingId}
          markingAll={markingAll}
        />
      </section>

      {/* Account deletion section */}
      <DeleteAccountSection />
    </div>
  );
}
