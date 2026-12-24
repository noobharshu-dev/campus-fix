import { Clock, MapPin, Upload, Users } from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatDaysOpen } from "@/lib/utils/dates";
import { STATUS_META } from "@/lib/utils/status";
import type { PublicIssue } from "@/types/database";

export interface IssueCardProps {
  issue: PublicIssue;
}

/**
 * Public board card displaying an issue from the public_issues view.
 * Links to /issue/[id]. Never shows or receives reporter identity.
 */
export function IssueCard({ issue }: IssueCardProps) {
  const statusMeta = STATUS_META[issue.status];
  const locationText = `${issue.block} · ${issue.floor} · ${issue.room}`;
  const isOverdue = !statusMeta.isClosed && issue.daysOpen >= 7;

  return (
    <Link
      href={`/issue/${issue.id}`}
      className="group block rounded-[var(--radius-lg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--focus-ring)]"
    >
      <article className="surface-card flex h-full flex-col overflow-hidden transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] group-hover:-translate-y-0.5">
        {issue.reportPhotoUrl ? (
          <div className="relative aspect-[16/10] w-full bg-[var(--surface-subtle)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={issue.reportPhotoUrl}
              alt={`Reported issue: ${issue.category}, ${issue.block}, ${issue.room}`}
              width={640}
              height={400}
              loading="lazy"
              className="h-full w-full object-cover"
            />
            {issue.reportPhotoSource === "upload" && (
              <span className="absolute end-3 top-3 inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--surface)]/92 px-2.5 py-1 text-[var(--text-xs)] font-semibold text-[var(--text)] shadow-[var(--shadow-sm)]">
                <Upload className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Uploaded</span>
              </span>
            )}
          </div>
        ) : (
          <div className="flex aspect-[16/10] w-full items-center justify-center bg-[var(--surface-subtle)] text-[var(--text-sm)] text-[var(--text-muted)]">
            <span>No photo attached</span>
          </div>
        )}

        <div className="flex flex-1 flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <StatusBadge status={issue.status} />
            <span className="rounded-[var(--radius-pill)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-xs)] font-medium text-[var(--text-muted)]">
              {issue.department}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <h2 className="text-[var(--text-h2)] font-bold leading-snug group-hover:text-[var(--brand)]">
              {issue.category}
            </h2>
            <p className="inline-flex items-start gap-1.5 text-[var(--text-sm)] text-[var(--text-muted)]">
              <MapPin
                className="mt-0.5 h-4 w-4 shrink-0 text-[var(--brand)]"
                aria-hidden="true"
              />
              <span>{locationText}</span>
            </p>
          </div>

          {issue.description && (
            <p className="line-clamp-2 text-[var(--text-sm)] text-[var(--text)]">
              {issue.description}
            </p>
          )}

          <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2 text-[var(--text-xs)] font-medium text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1.5 text-[var(--text)]">
              <Users
                className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]"
                aria-hidden="true"
              />
              <span className="font-mono-num font-semibold">
                {issue.reportCount}
              </span>
              <span>{issue.reportCount === 1 ? "report" : "reports"}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 ${
                isOverdue ? "font-semibold text-[var(--status-reopened-fg)]" : ""
              }`}
            >
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono-num">
                {formatDaysOpen(issue.daysOpen, statusMeta.isClosed)}
              </span>
            </span>
          </div>
        </div>
      </article>
    </Link>
  );
}
