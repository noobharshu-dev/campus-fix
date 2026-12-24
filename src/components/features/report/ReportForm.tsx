"use client";

import { useQueryClient } from "@tanstack/react-query";
import { Check, ExternalLink, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState, type FormEvent } from "react";
import { CameraCapture } from "@/components/features/report/CameraCapture";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useDraft } from "@/hooks/useDraft";
import { useSimilarIssues } from "@/hooks/useSimilarIssues";
import {
  addMeToo,
  hasActiveSession,
  submitIssue,
  uploadIssuePhoto,
} from "@/lib/api/issuesClient";
import { AppError, toUserMessage } from "@/lib/errors";
import { formatDaysOpen } from "@/lib/utils/dates";
import { dataUrlToBlob } from "@/lib/utils/photo";
import type { Category, Location } from "@/types/database";

const MAX_DESCRIPTION_LENGTH = 1000;

export interface ReportFormProps {
  categories: Category[];
  locations: Location[];
  initialLoggedIn: boolean;
}

/**
 * Fast, thumb-friendly report form: photo -> location chip -> category chip -> send.
 * Draft survives back navigation, refresh, rotation, and login redirects.
 */
export function ReportForm({
  categories,
  locations,
  initialLoggedIn,
}: ReportFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { draft, hydrated, updateDraft, clearDraft } = useDraft();

  const photoBlobRef = useRef<Blob | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitStep, setSubmitStep] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [meTooBusyId, setMeTooBusyId] = useState<string | null>(null);
  const [meTooDoneIds, setMeTooDoneIds] = useState<Set<string>>(new Set());
  const [meTooMessage, setMeTooMessage] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(initialLoggedIn);

  const locationsByBlock = useMemo(() => {
    const groups = new Map<string, Location[]>();
    for (const loc of locations) {
      const existing = groups.get(loc.block);
      if (existing) {
        existing.push(loc);
      } else {
        groups.set(loc.block, [loc]);
      }
    }
    return Array.from(groups.entries());
  }, [locations]);

  const { data: similarIssues = [], isFetching: loadingSimilar } =
    useSimilarIssues(draft.locationId, draft.categoryId);

  async function handleMeToo(issueId: string) {
    if (meTooBusyId) return;
    setMeTooBusyId(issueId);
    setMeTooMessage(null);
    setFormError(null);

    try {
      const loggedIn = isLoggedIn || (await hasActiveSession());
      if (!loggedIn) {
        router.push("/login?next=/report");
        return;
      }
      setIsLoggedIn(true);
      await addMeToo(issueId);
      setMeTooDoneIds((prev) => new Set(prev).add(issueId));
      setMeTooMessage("Added your Me too vote! This raises its priority.");
      await queryClient.invalidateQueries({
        queryKey: ["similar-open-issues", draft.locationId, draft.categoryId],
      });
      await queryClient.invalidateQueries({ queryKey: ["public-issues"] });
    } catch (error) {
      if (error instanceof AppError && error.code === "AUTH_REQUIRED") {
        router.push("/login?next=/report");
        return;
      }
      setFormError(toUserMessage(error));
    } finally {
      setMeTooBusyId(null);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setFormError(null);

    if (!draft.photoDataUrl || !draft.photoSource) {
      setFormError("Please take or upload a photo first.");
      return;
    }
    if (!draft.locationId) {
      setFormError("Please pick where the issue is located.");
      return;
    }
    if (!draft.categoryId) {
      setFormError("Please pick a category.");
      return;
    }

    setSubmitting(true);
    try {
      setSubmitStep("Checking login...");
      const loggedIn = await hasActiveSession();
      if (!loggedIn) {
        // Draft is already persisted in sessionStorage by useDraft().
        router.push("/login?next=/report");
        return;
      }
      setIsLoggedIn(true);

      setSubmitStep("Uploading photo...");
      const blob =
        photoBlobRef.current ?? (await dataUrlToBlob(draft.photoDataUrl));
      const photoPath = await uploadIssuePhoto(blob);

      setSubmitStep("Saving report...");
      const newIssueId = await submitIssue({
        categoryId: draft.categoryId,
        locationId: draft.locationId,
        description: draft.description,
        photoPath,
        photoSource: draft.photoSource,
      });

      clearDraft();
      photoBlobRef.current = null;
      await queryClient.invalidateQueries({ queryKey: ["public-issues"] });
      router.push(`/issue/${newIssueId}`);
    } catch (error) {
      if (error instanceof AppError && error.code === "AUTH_REQUIRED") {
        router.push("/login?next=/report");
        return;
      }
      setFormError(toUserMessage(error));
    } finally {
      setSubmitting(false);
      setSubmitStep(null);
    }
  }

  if (!hydrated) {
    return (
      <div className="flex flex-col gap-4">
        <div className="h-44 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
        <div className="h-28 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {/* Step 1: Photo */}
      <CameraCapture
        allowUpload={true}
        photoDataUrl={draft.photoDataUrl}
        photoSource={draft.photoSource}
        onPhotoSelected={({ blob, dataUrl, source }) => {
          photoBlobRef.current = blob;
          updateDraft({ photoDataUrl: dataUrl, photoSource: source });
        }}
        onClearPhoto={() => {
          photoBlobRef.current = null;
          updateDraft({ photoDataUrl: null, photoSource: null });
        }}
      />

      {/* Step 2: Location chips */}
      <fieldset className="flex flex-col gap-2.5">
        <legend className="text-[var(--text-sm)] font-semibold text-[var(--text)]">
          2. Where is it?
        </legend>

        {locationsByBlock.length === 0 ? (
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            No locations configured yet. Add rows to the{" "}
            <code>locations</code> table in Supabase.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {locationsByBlock.map(([block, blockLocations]) => (
              <div key={block} className="flex flex-col gap-2">
                <p className="text-[var(--text-xs)] font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                  {block}
                </p>
                <div className="flex flex-wrap gap-2">
                  {blockLocations.map((loc) => {
                    const selected = draft.locationId === loc.id;
                    return (
                      <button
                        key={loc.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => updateDraft({ locationId: loc.id })}
                        className={`inline-flex min-h-[var(--tap-min)] items-center gap-1.5 whitespace-nowrap rounded-[var(--radius-md)] px-3.5 py-2 text-[var(--text-sm)] font-semibold transition-colors duration-[var(--duration-fast)] ${
                          selected
                            ? "bg-[var(--brand)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)]"
                            : "bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--surface-strong)]"
                        }`}
                      >
                        <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>
                          {loc.floor} · {loc.room}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </fieldset>

      {/* Step 3: Category chips */}
      <fieldset className="flex flex-col gap-2.5">
        <legend className="text-[var(--text-sm)] font-semibold text-[var(--text)]">
          3. What is broken?
        </legend>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => {
            const selected = draft.categoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selected}
                onClick={() => updateDraft({ categoryId: cat.id })}
                className={`min-h-[var(--tap-min)] whitespace-nowrap rounded-[var(--radius-pill)] px-4 py-2 text-[var(--text-sm)] font-semibold transition-colors duration-[var(--duration-fast)] ${
                  selected
                    ? "bg-[var(--brand)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)]"
                    : "bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--surface-strong)]"
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      {/* Similar open issues check */}
      {(loadingSimilar || similarIssues.length > 0) && (
        <section
          aria-label="Similar open issues"
          className="flex flex-col gap-3 rounded-[var(--radius-lg)] bg-[var(--brand-soft)] p-4"
        >
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[var(--text-sm)] font-bold text-[var(--brand-ink)]">
              {loadingSimilar
                ? "Checking for similar open issues..."
                : "Already reported here — add Me too instead"}
            </h2>
            {!loadingSimilar && (
              <p className="text-[var(--text-xs)] text-[var(--brand-ink)]">
                Tapping &ldquo;Me too&rdquo; raises priority without creating a
                duplicate report.
              </p>
            )}
          </div>

          {meTooMessage && (
            <p
              role="status"
              className="rounded-[var(--radius-md)] bg-[var(--status-resolved-bg)] px-3 py-2 text-[var(--text-xs)] font-semibold text-[var(--status-resolved-fg)]"
            >
              {meTooMessage}
            </p>
          )}

          {similarIssues.map((issue) => {
            const done = meTooDoneIds.has(issue.id);
            return (
              <div
                key={issue.id}
                className="flex flex-col gap-2.5 rounded-[var(--radius-md)] bg-[var(--surface)] p-3 shadow-[var(--shadow-sm)] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={issue.status} />
                    <span className="inline-flex items-center gap-1 text-[var(--text-xs)] font-semibold text-[var(--text)]">
                      <Users className="h-3.5 w-3.5 text-[var(--brand)]" aria-hidden="true" />
                      <span className="font-mono-num">{issue.reportCount}</span>
                    </span>
                    <span className="font-mono-num text-[var(--text-xs)] text-[var(--text-muted)]">
                      {formatDaysOpen(issue.daysOpen, false)}
                    </span>
                  </div>
                  {issue.description && (
                    <p className="line-clamp-2 text-[var(--text-sm)] text-[var(--text)]">
                      {issue.description}
                    </p>
                  )}
                  <Link
                    href={`/issue/${issue.id}`}
                    className="inline-flex items-center gap-1 text-[var(--text-xs)] font-semibold text-[var(--brand)] underline underline-offset-2"
                  >
                    <span>View issue</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                </div>

                <Button
                  size="sm"
                  variant={done ? "secondary" : "primary"}
                  disabled={done || meTooBusyId === issue.id}
                  onClick={() => void handleMeToo(issue.id)}
                >
                  {done && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span>
                    {done
                      ? "Added"
                      : meTooBusyId === issue.id
                        ? "Adding..."
                        : "Add Me too"}
                  </span>
                </Button>
              </div>
            );
          })}
        </section>
      )}

      {/* Optional description */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor="report-description"
            className="text-[var(--text-sm)] font-semibold text-[var(--text)]"
          >
            Short note (optional)
          </label>
          <span className="font-mono-num text-[var(--text-xs)] text-[var(--text-muted)]">
            {draft.description.length}/{MAX_DESCRIPTION_LENGTH}
          </span>
        </div>
        <textarea
          id="report-description"
          rows={3}
          maxLength={MAX_DESCRIPTION_LENGTH}
          placeholder="Example: Fan near the window makes a loud noise and does not spin."
          value={draft.description}
          onChange={(e) => updateDraft({ description: e.target.value })}
          className="w-full rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-3.5 py-2.5 text-[var(--text-body)] text-[var(--text)] placeholder:text-[var(--text-muted)]"
        />
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          {formError}
        </div>
      )}

      <div className="flex flex-col gap-2.5 pt-1">
        <p className="text-[var(--text-xs)] text-[var(--text-muted)]">
          Your photo and report are public. Your name is not shown. Please avoid
          faces.
          {!isLoggedIn &&
            " You will be asked to log in when you send — your draft is saved."}
        </p>

        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? submitStep ?? "Sending..." : "Send report"}
        </Button>
      </div>
    </form>
  );
}
