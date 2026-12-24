"use client";

import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquare,
  Play,
  RotateCcw,
  Upload,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { CameraCapture } from "@/components/features/report/CameraCapture";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { hodReply, markDone, markInProgress } from "@/lib/api/hodClient";
import { uploadIssuePhoto } from "@/lib/api/issuesClient";
import { toUserMessage } from "@/lib/errors";
import { formatDaysOpen, formatLocalDate } from "@/lib/utils/dates";
import { STATUS_META } from "@/lib/utils/status";
import type { HodQueueIssue, PhotoKind } from "@/types/database";

const MAX_HANDLED_BY_LENGTH = 100;
const MAX_REPLY_LENGTH = 500;

const PHOTO_KIND_LABEL: Record<PhotoKind, string> = {
  report: "Original report",
  done: "Marked done",
  confirm: "Confirmed fixed",
  reopen: "Reopened (disputed)",
};

export interface HodIssueCardProps {
  issue: HodQueueIssue;
  onUpdated: () => Promise<void>;
}

/**
 * Tap-friendly single-screen action card for the HOD queue.
 * Enforces live-camera-only capture (no gallery picker) for optional Done proof photos.
 */
export function HodIssueCard({ issue, onUpdated }: HodIssueCardProps) {
  const statusMeta = STATUS_META[issue.status];
  const isDisputed = issue.status === "reopened";
  const isDone = issue.status === "done";
  const canStartWork =
    issue.status === "reported" || issue.status === "reopened";
  const isOverdue = !statusMeta.isClosed && issue.daysOpen >= 7;
  const locationText = `${issue.block} · ${issue.floor} · ${issue.room}`;

  const [handledBy, setHandledBy] = useState(issue.handledBy ?? "");
  const [showDonePanel, setShowDonePanel] = useState(false);
  const donePhotoBlobRef = useRef<Blob | null>(null);
  const [donePhotoDataUrl, setDonePhotoDataUrl] = useState<string | null>(null);

  const [replyText, setReplyText] = useState("");
  const [busyAction, setBusyAction] = useState<
    "start" | "done" | "reply" | null
  >(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleStartWork() {
    if (busyAction) return;
    setBusyAction("start");
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await markInProgress(issue.id, handledBy);
      setSuccessMessage("Marked as in progress.");
      await onUpdated();
    } catch (error) {
      setErrorMessage(toUserMessage(error));
      await onUpdated();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleConfirmDone() {
    if (busyAction) return;
    setBusyAction("done");
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      let photoPath: string | null = null;
      if (donePhotoBlobRef.current) {
        photoPath = await uploadIssuePhoto(donePhotoBlobRef.current);
      }
      await markDone({
        issueId: issue.id,
        photoPath,
        handledBy,
      });
      donePhotoBlobRef.current = null;
      setDonePhotoDataUrl(null);
      setShowDonePanel(false);
      setSuccessMessage(
        "Marked done. The reporter now has 3 days to confirm or reopen."
      );
      await onUpdated();
    } catch (error) {
      setErrorMessage(toUserMessage(error));
      await onUpdated();
    } finally {
      setBusyAction(null);
    }
  }

  async function handleReplySubmit() {
    if (busyAction) return;
    const trimmed = replyText.trim();
    if (!trimmed) {
      setErrorMessage("Please write a short reply before sending.");
      return;
    }

    setBusyAction("reply");
    setErrorMessage(null);
    setSuccessMessage(null);
    try {
      await hodReply(issue.id, trimmed);
      setReplyText("");
      setSuccessMessage("Reply posted.");
      await onUpdated();
    } catch (error) {
      setErrorMessage(toUserMessage(error));
    } finally {
      setBusyAction(null);
    }
  }

  const reportPhoto = issue.photos.find((p) => p.kind === "report");
  const reopenPhotos = issue.photos.filter((p) => p.kind === "reopen");
  const earlierPhotos = issue.photos.filter((p) => p.kind !== "reopen");

  return (
    <article
      className={`surface-card flex flex-col gap-4 overflow-hidden p-4 sm:p-5 ${
        isDisputed ? "ring-2 ring-[var(--status-reopened-fg)]/45" : ""
      }`}
    >
      {/* Disputed banner pinned on top of card */}
      {isDisputed && (
        <div className="flex flex-wrap items-center gap-2 rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-3 py-2 text-[var(--text-sm)] font-semibold text-[var(--status-reopened-fg)]">
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Disputed by reporter
            {issue.reopenCount >= 2 ? " — flagged for admin review" : ""}
          </span>
        </div>
      )}

      {/* Header row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={issue.status} />
            <span className="rounded-[var(--radius-pill)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-xs)] font-semibold text-[var(--text-muted)]">
              {issue.department}
            </span>
            <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--brand-soft)] px-2.5 py-1 text-[var(--text-xs)] font-semibold text-[var(--brand-ink)]">
              <Users className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="font-mono-num">{issue.reportCount}</span>
              <span>{issue.reportCount === 1 ? "report" : "reports"}</span>
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <h2 className="text-[var(--text-h2)] font-bold leading-snug">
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
            <p className="text-[var(--text-sm)] text-[var(--text)]">
              {issue.description}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-xs)] font-medium text-[var(--text-muted)]">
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

            <Link
              href={`/issue/${issue.id}`}
              className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] underline underline-offset-2"
            >
              <span>Open details</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </Link>
          </div>
        </div>

        {/* Compact thumbnail on non-disputed issues */}
        {!isDisputed && reportPhoto && (
          <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-[var(--surface-subtle)] sm:w-44">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={reportPhoto.url}
              alt={`Reported issue: ${issue.category}, ${issue.block}, ${issue.room}`}
              width={320}
              height={200}
              loading="lazy"
              className="h-full w-full object-cover"
            />
            {reportPhoto.source === "upload" && (
              <span className="absolute end-2 top-2 inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--surface)]/92 px-2 py-0.5 text-[var(--text-xs)] font-semibold text-[var(--text)] shadow-[var(--shadow-sm)]">
                <Upload className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>Uploaded</span>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Disputed issues: show new reopen photo(s) next to earlier photos + reply box */}
      {isDisputed && (
        <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] p-3.5 sm:p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[...reopenPhotos, ...earlierPhotos].map((photo) => (
              <figure
                key={photo.id}
                className="flex flex-col overflow-hidden rounded-[var(--radius-md)] bg-[var(--surface)] shadow-[var(--shadow-sm)]"
              >
                <div className="relative aspect-[16/10] w-full bg-[var(--surface-subtle)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={`${PHOTO_KIND_LABEL[photo.kind]}: ${issue.category}, ${issue.block}, ${issue.room}`}
                    width={480}
                    height={300}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  {photo.source === "upload" && (
                    <span className="absolute end-2 top-2 inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--surface)]/92 px-2 py-0.5 text-[var(--text-xs)] font-semibold text-[var(--text)] shadow-[var(--shadow-sm)]">
                      <Upload className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Uploaded</span>
                    </span>
                  )}
                </div>
                <figcaption className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[var(--text-xs)]">
                  <span className="font-semibold text-[var(--text)]">
                    {PHOTO_KIND_LABEL[photo.kind]}
                  </span>
                  <span className="font-mono-num text-[var(--text-muted)]">
                    {formatLocalDate(photo.createdAt)}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>

          {issue.hodNotes.length > 0 && (
            <div className="flex flex-col gap-2">
              <p className="text-[var(--text-xs)] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                Previous department notes
              </p>
              <ul className="flex flex-col gap-2">
                {issue.hodNotes.map((note) => (
                  <li
                    key={note.id}
                    className="rounded-[var(--radius-md)] bg-[var(--surface)] px-3 py-2 text-[var(--text-sm)]"
                  >
                    <p className="text-[var(--text)]">{note.note}</p>
                    <p className="mt-0.5 font-mono-num text-[var(--text-xs)] text-[var(--text-muted)]">
                      {formatLocalDate(note.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-2">
              <label
                htmlFor={`reply-${issue.id}`}
                className="inline-flex items-center gap-1.5 text-[var(--text-sm)] font-semibold text-[var(--text)]"
              >
                <MessageSquare
                  className="h-4 w-4 shrink-0 text-[var(--brand)]"
                  aria-hidden="true"
                />
                <span>Department reply</span>
              </label>
              <span className="font-mono-num text-[var(--text-xs)] text-[var(--text-muted)]">
                {replyText.length}/{MAX_REPLY_LENGTH}
              </span>
            </div>
            <textarea
              id={`reply-${issue.id}`}
              rows={2}
              maxLength={MAX_REPLY_LENGTH}
              placeholder="Explain what was checked or when the repair team will return..."
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--text-sm)] text-[var(--text)] placeholder:text-[var(--text-muted)]"
            />
            <div>
              <Button
                variant="secondary"
                size="sm"
                disabled={busyAction !== null}
                onClick={() => void handleReplySubmit()}
              >
                {busyAction === "reply" ? "Sending reply..." : "Send reply"}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Action controls for open issues */}
      {!isDone && (
        <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <label
                htmlFor={`handled-by-${issue.id}`}
                className="text-[var(--text-xs)] font-semibold text-[var(--text-muted)]"
              >
                Handled by (optional)
              </label>
              <input
                id={`handled-by-${issue.id}`}
                type="text"
                maxLength={MAX_HANDLED_BY_LENGTH}
                placeholder="e.g. College electrician"
                value={handledBy}
                onChange={(e) => setHandledBy(e.target.value)}
                className="min-h-[var(--tap-min)] w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--text-sm)] text-[var(--text)] placeholder:text-[var(--text-muted)]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              {canStartWork && (
                <Button
                  variant="secondary"
                  disabled={busyAction !== null}
                  onClick={() => void handleStartWork()}
                >
                  <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {busyAction === "start" ? "Starting..." : "Start work"}
                  </span>
                </Button>
              )}

              <Button
                variant={showDonePanel ? "secondary" : "primary"}
                disabled={busyAction !== null}
                onClick={() => setShowDonePanel((prev) => !prev)}
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{showDonePanel ? "Cancel done" : "Mark as done"}</span>
              </Button>
            </div>
          </div>

          {showDonePanel && (
            <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] p-3.5 sm:p-4">
              <p className="text-[var(--text-xs)] text-[var(--text-muted)]">
                Live photo is optional when marking done. Gallery uploads are
                disabled for proof photos.
              </p>

              <CameraCapture
                allowUpload={false}
                label="Optional live photo of the fix"
                photoDataUrl={donePhotoDataUrl}
                photoSource={donePhotoDataUrl ? "camera" : null}
                onPhotoSelected={({ blob, dataUrl }) => {
                  donePhotoBlobRef.current = blob;
                  setDonePhotoDataUrl(dataUrl);
                }}
                onClearPhoto={() => {
                  donePhotoBlobRef.current = null;
                  setDonePhotoDataUrl(null);
                }}
              />

              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={busyAction !== null}
                  onClick={() => void handleConfirmDone()}
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {busyAction === "done"
                      ? "Saving..."
                      : donePhotoDataUrl
                        ? "Confirm done with photo"
                        : "Confirm done (no photo)"}
                  </span>
                </Button>
                <Button
                  variant="ghost"
                  disabled={busyAction !== null}
                  onClick={() => {
                    donePhotoBlobRef.current = null;
                    setDonePhotoDataUrl(null);
                    setShowDonePanel(false);
                  }}
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {isDone && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-3 text-[var(--text-xs)] text-[var(--text-muted)]">
          <span>
            Waiting for the reporter to confirm with a live photo (auto-closes
            after 3 days).
          </span>
          {issue.handledBy && (
            <span className="font-medium text-[var(--text)]">
              Handled by: {issue.handledBy}
            </span>
          )}
        </div>
      )}

      {successMessage && (
        <p
          role="status"
          className="rounded-[var(--radius-md)] bg-[var(--status-resolved-bg)] px-3 py-2 text-[var(--text-sm)] font-medium text-[var(--status-resolved-fg)]"
        >
          {successMessage}
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-3 py-2 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          {errorMessage}
        </p>
      )}
    </article>
  );
}
