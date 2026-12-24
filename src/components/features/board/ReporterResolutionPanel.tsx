"use client";

import { useQueryClient } from "@tanstack/react-query";
import { BadgeCheck, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { CameraCapture } from "@/components/features/report/CameraCapture";
import { Button } from "@/components/ui/Button";
import { uploadIssuePhoto } from "@/lib/api/issuesClient";
import { confirmFixed, reopenIssue } from "@/lib/api/myClient";
import { toUserMessage } from "@/lib/errors";
import type { IssueStatus } from "@/types/database";

export interface ReporterResolutionPanelProps {
  issueId: string;
  status: IssueStatus;
}

type ResolutionMode = "confirm" | "reopen" | null;

/**
 * Shown on /issue/[id] strictly to the original reporter when an issue is
 * marked done (confirm or reopen) or auto_closed (reopen).
 * Requires a live-camera photo (allowUpload={false}) — never a gallery picker.
 */
export function ReporterResolutionPanel({
  issueId,
  status,
}: ReporterResolutionPanelProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const photoBlobRef = useRef<Blob | null>(null);

  const [mode, setMode] = useState<ResolutionMode>(null);
  const [photoDataUrl, setPhotoDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [stepLabel, setStepLabel] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isDone = status === "done";
  const isAutoClosed = status === "auto_closed";

  if (!isDone && !isAutoClosed) {
    return null;
  }

  function openMode(next: "confirm" | "reopen") {
    photoBlobRef.current = null;
    setPhotoDataUrl(null);
    setErrorMessage(null);
    setSuccessMessage(null);
    setMode(next);
  }

  function cancelMode() {
    photoBlobRef.current = null;
    setPhotoDataUrl(null);
    setErrorMessage(null);
    setMode(null);
  }

  async function handleSubmit() {
    if (!mode || busy) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!photoBlobRef.current) {
      setErrorMessage("Please take a live camera photo first.");
      return;
    }

    setBusy(true);
    try {
      setStepLabel("Uploading live photo...");
      const photoPath = await uploadIssuePhoto(photoBlobRef.current);

      if (mode === "confirm") {
        setStepLabel("Confirming fix...");
        await confirmFixed(issueId, photoPath);
        setSuccessMessage(
          "Thank you! This issue is now verified fixed with your proof photo."
        );
      } else {
        setStepLabel("Reopening issue...");
        await reopenIssue(issueId, photoPath);
        setSuccessMessage(
          "Issue reopened as disputed. The department head has been notified."
        );
      }

      photoBlobRef.current = null;
      setPhotoDataUrl(null);
      setMode(null);

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["public-issues"] }),
        queryClient.invalidateQueries({ queryKey: ["hod-queue"] }),
      ]);
      router.refresh();
    } catch (error) {
      setErrorMessage(toUserMessage(error));
      router.refresh();
    } finally {
      setBusy(false);
      setStepLabel(null);
    }
  }

  return (
    <section
      aria-label="Verify whether the issue is fixed"
      className="surface-card flex flex-col gap-4 border-s-4 border-[var(--brand)] p-5 sm:p-6"
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-[var(--text-h2)] font-bold">
          {isDone ? "Is it fixed?" : "Still broken?"}
        </h2>
        <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
          {isDone
            ? "The department marked this issue done. Take a live photo to confirm the fix or reopen it as still broken. Without a reply it auto-closes after 3 days."
            : "This issue was auto-closed without verification. If the problem is still there, take a live photo to reopen it for the department."}
        </p>
      </div>

      {!mode && !successMessage && (
        <div className="flex flex-wrap gap-2.5">
          {isDone && (
            <Button onClick={() => openMode("confirm")}>
              <BadgeCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Yes, it is fixed</span>
            </Button>
          )}
          <Button
            variant={isDone ? "secondary" : "primary"}
            onClick={() => openMode("reopen")}
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Still broken</span>
          </Button>
        </div>
      )}

      {mode && (
        <div className="flex flex-col gap-4 rounded-[var(--radius-lg)] bg-[var(--surface-subtle)] p-4">
          <p className="text-[var(--text-sm)] font-semibold text-[var(--text)]">
            {mode === "confirm"
              ? "Take a live photo proving it is fixed"
              : "Take a new live photo showing it is still broken"}
          </p>

          <CameraCapture
            allowUpload={false}
            label={
              mode === "confirm"
                ? "Live confirmation photo (required)"
                : "Live reopen photo (required)"
            }
            photoDataUrl={photoDataUrl}
            photoSource={photoDataUrl ? "camera" : null}
            onPhotoSelected={({ blob, dataUrl }) => {
              photoBlobRef.current = blob;
              setPhotoDataUrl(dataUrl);
              setErrorMessage(null);
            }}
            onClearPhoto={() => {
              photoBlobRef.current = null;
              setPhotoDataUrl(null);
            }}
          />

          <div className="flex flex-wrap gap-2">
            <Button
              disabled={busy || !photoDataUrl}
              onClick={() => void handleSubmit()}
            >
              {busy
                ? stepLabel ?? "Saving..."
                : mode === "confirm"
                  ? "Confirm fixed"
                  : "Reopen issue"}
            </Button>
            <Button variant="ghost" disabled={busy} onClick={cancelMode}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {successMessage && (
        <p
          role="status"
          className="rounded-[var(--radius-md)] bg-[var(--status-resolved-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-resolved-fg)]"
        >
          {successMessage}
        </p>
      )}

      {errorMessage && (
        <p
          role="alert"
          className="rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          {errorMessage}
        </p>
      )}
    </section>
  );
}
