import { ArrowLeft, Clock, MapPin, Upload, UserCheck } from "lucide-react";
import Link from "next/link";
import { BeforeAfterSlider } from "@/components/features/board/BeforeAfterSlider";
import { IssueMeTooButton } from "@/components/features/board/IssueMeTooButton";
import { ReporterResolutionPanel } from "@/components/features/board/ReporterResolutionPanel";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDaysOpen, formatLocalDate } from "@/lib/utils/dates";
import { STATUS_META } from "@/lib/utils/status";
import type { PhotoKind, PublicIssueDetail } from "@/types/database";

const PHOTO_KIND_LABEL: Record<PhotoKind, string> = {
  report: "Before (report)",
  done: "Marked done (HOD)",
  confirm: "Confirmed fixed (reporter)",
  reopen: "Reopened (still broken)",
};

const EVENT_LABEL: Record<string, string> = {
  reported: "Reported by student",
  in_progress: "Marked in progress",
  done: "Marked done by department",
  resolved: "Confirmed fixed by reporter",
  reopened: "Reopened as disputed",
  auto_closed: "Auto-closed (not verified)",
  hod_note: "Department reply",
  hidden: "Hidden from public board",
  unhidden: "Restored to public board",
  reminder_day1: "Day 1 confirmation reminder sent",
  reminder_day2: "Day 2 confirmation reminder sent",
};

export interface IssueDetailViewProps {
  detail: PublicIssueDetail;
  initialLoggedIn: boolean;
}

/**
 * Full public issue detail view: before/after proof photos, Me too action,
 * and status history (when permitted by RLS).
 */
export function IssueDetailView({
  detail,
  initialLoggedIn,
}: IssueDetailViewProps) {
  const { issue, photos, events, canSeeEvents } = detail;
  const statusMeta = STATUS_META[issue.status];
  const isOpen =
    issue.status === "reported" ||
    issue.status === "in_progress" ||
    issue.status === "reopened";
  const isOverdue = !statusMeta.isClosed && issue.daysOpen >= 7;
  const locationText = `${issue.block} · ${issue.floor} · ${issue.room}`;
  const daysLabel = formatDaysOpen(issue.daysOpen, statusMeta.isClosed);

  const reportPhoto = photos.find((p) => p.kind === "report");
  const afterPhoto =
    photos.find((p) => p.kind === "confirm") ??
    photos.find((p) => p.kind === "done");

  return (
    <div className="mx-auto flex max-w-[var(--container-max)] flex-col gap-6 px-4 py-6 md:px-6 md:py-10">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-1.5 text-[var(--text-sm)] font-semibold text-[var(--brand)] hover:underline"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Back to public board</span>
      </Link>

      {/* Header card */}
      <section className="surface-card flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <StatusBadge status={issue.status} />
          <span className="rounded-[var(--radius-pill)] bg-[var(--surface-subtle)] px-3 py-1 text-[var(--text-xs)] font-semibold text-[var(--text-muted)]">
            {issue.department}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <h1 className="text-[var(--text-h1)] font-bold">{issue.category}</h1>
          <p className="inline-flex items-start gap-1.5 text-[var(--text-body)] text-[var(--text-muted)]">
            <MapPin
              className="mt-1 h-4 w-4 shrink-0 text-[var(--brand)]"
              aria-hidden="true"
            />
            <span>{locationText}</span>
          </p>
        </div>

        {issue.description && (
          <p className="text-[var(--text-body)] text-[var(--text)]">
            {issue.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[var(--text-sm)] text-[var(--text-muted)]">
          <span
            className={`inline-flex items-center gap-1.5 ${
              isOverdue ? "font-semibold text-[var(--status-reopened-fg)]" : ""
            }`}
          >
            <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-mono-num">{daysLabel}</span>
          </span>

          <span>
            Reported{" "}
            <span className="font-mono-num">
              {formatLocalDate(issue.createdAt)}
            </span>
          </span>

          {issue.handledBy && (
            <span className="inline-flex items-center gap-1.5 text-[var(--text)]">
              <UserCheck
                className="h-4 w-4 shrink-0 text-[var(--brand)]"
                aria-hidden="true"
              />
              <span>Handled by: {issue.handledBy}</span>
            </span>
          )}
        </div>

        {isOpen && (
          <div className="border-t border-[var(--border)] pt-4">
            <IssueMeTooButton
              issueId={issue.id}
              initialCount={issue.reportCount}
              initialLoggedIn={initialLoggedIn}
            />
          </div>
        )}
      </section>

      {/* Reporter confirmation or reopen panel (strictly original reporter) */}
      {detail.isReporter &&
        (issue.status === "done" || issue.status === "auto_closed") && (
          <ReporterResolutionPanel issueId={issue.id} status={issue.status} />
        )}

      {/* Signature before/after comparison when both photos exist */}
      {reportPhoto && afterPhoto && (
        <BeforeAfterSlider
          beforeUrl={reportPhoto.url}
          afterUrl={afterPhoto.url}
          beforeAlt={`Before fix: ${issue.category}, ${issue.block}, ${issue.room}`}
          afterAlt={`After fix: ${issue.category}, ${issue.block}, ${issue.room}`}
          daysLabel={daysLabel}
        />
      )}

      {/* Side-by-side photo gallery */}
      <section aria-label="Issue photos" className="flex flex-col gap-3">
        <h2 className="text-[var(--text-h2)] font-bold">
          {photos.length > 1 ? "Photos & timestamps" : "Reported photo"}
        </h2>

        {photos.length === 0 ? (
          <p className="surface-card p-6 text-[var(--text-sm)] text-[var(--text-muted)]">
            No photos are attached to this issue.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {photos.map((photo) => (
              <figure
                key={photo.id}
                className="surface-card flex flex-col overflow-hidden"
              >
                <div className="relative aspect-[16/10] w-full bg-[var(--surface-subtle)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={`${PHOTO_KIND_LABEL[photo.kind]}: ${issue.category}, ${issue.block}, ${issue.room}`}
                    width={640}
                    height={400}
                    className="h-full w-full object-cover"
                  />
                  {photo.source === "upload" && (
                    <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--surface)]/92 px-2.5 py-1 text-[var(--text-xs)] font-semibold text-[var(--text)] shadow-[var(--shadow-sm)]">
                      <Upload className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Uploaded</span>
                    </span>
                  )}
                </div>
                <figcaption className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-[var(--text-sm)]">
                  <span className="font-semibold text-[var(--text)]">
                    {PHOTO_KIND_LABEL[photo.kind]}
                  </span>
                  <span className="font-mono-num text-[var(--text-xs)] text-[var(--text-muted)]">
                    {formatLocalDate(photo.createdAt)}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </section>

      {/* Status history (shown when RLS allows reading issue_events) */}
      {canSeeEvents && events.length > 0 && (
        <section aria-label="Status history" className="surface-card p-5 sm:p-6">
          <h2 className="mb-3 text-[var(--text-h2)] font-bold">
            Status history
          </h2>
          <ol className="flex flex-col gap-3">
            {events.map((ev) => (
              <li
                key={ev.id}
                className="flex flex-col gap-0.5 rounded-[var(--radius-md)] bg-[var(--surface-subtle)] px-3.5 py-2.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-[var(--text-sm)] font-semibold text-[var(--text)]">
                    {EVENT_LABEL[ev.event] ?? ev.event}
                  </span>
                  <span className="font-mono-num text-[var(--text-xs)] text-[var(--text-muted)]">
                    {formatLocalDate(ev.createdAt)}
                  </span>
                </div>
                {ev.note && (
                  <p className="text-[var(--text-sm)] text-[var(--text)]">
                    {ev.note}
                  </p>
                )}
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  );
}
