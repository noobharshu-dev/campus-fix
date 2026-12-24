"use client";

import {
  Ban,
  CircleAlert,
  ExternalLink,
  Eye,
  EyeOff,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { banUser, hideIssue, unbanUserByEmail } from "@/lib/api/adminClient";
import { toUserMessage } from "@/lib/errors";
import { formatLocalDate } from "@/lib/utils/dates";
import type { AdminIssueItem } from "@/types/database";

export interface AdminClientProps {
  initialIssues: AdminIssueItem[];
  initialError: string | null;
}

/**
 * Admin moderation dashboard: review second reopens, hide/unhide abusive issues,
 * ban abusive reporters, and unban users by email.
 */
export function AdminClient({ initialIssues, initialError }: AdminClientProps) {
  const router = useRouter();
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [confirmBanId, setConfirmBanId] = useState<string | null>(null);
  const [unbanEmail, setUnbanEmail] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(initialError);

  const reviewCount = initialIssues.filter((i) => i.adminReview).length;
  const hiddenCount = initialIssues.filter((i) => i.hidden).length;

  async function handleToggleHide(issue: AdminIssueItem) {
    const key = `hide-${issue.id}`;
    if (busyKey) return;
    setBusyKey(key);
    setFeedback(null);
    setErrorMessage(null);
    try {
      await hideIssue(issue.id, !issue.hidden);
      setFeedback(
        issue.hidden
          ? "Issue restored to the public board."
          : "Issue hidden from the public board."
      );
      router.refresh();
    } catch (error) {
      setErrorMessage(toUserMessage(error));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleBanUser(issue: AdminIssueItem) {
    if (!issue.reporterId || busyKey) return;
    const key = `ban-${issue.reporterId}`;
    setBusyKey(key);
    setFeedback(null);
    setErrorMessage(null);
    try {
      await banUser(issue.reporterId);
      setConfirmBanId(null);
      setFeedback(
        `User ${issue.reporterName ?? "account"} banned and email blocked from re-registering.`
      );
      router.refresh();
    } catch (error) {
      setErrorMessage(toUserMessage(error));
    } finally {
      setBusyKey(null);
    }
  }

  async function handleUnban(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busyKey) return;
    setBusyKey("unban");
    setFeedback(null);
    setErrorMessage(null);
    try {
      await unbanUserByEmail(unbanEmail);
      setFeedback(`Unbanned ${unbanEmail.trim().toLowerCase()}.`);
      setUnbanEmail("");
      router.refresh();
    } catch (error) {
      setErrorMessage(toUserMessage(error));
    } finally {
      setBusyKey(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 text-[var(--brand)]">
          <ShieldCheck className="h-6 w-6 shrink-0" aria-hidden="true" />
          <h1 className="text-[var(--text-h1)] font-bold">Admin moderation</h1>
        </div>
        <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
          Review second reopens, hide abusive reports, and manage banned emails.
        </p>
      </div>

      <div className="flex flex-wrap gap-3 text-[var(--text-sm)] font-semibold">
        <span className="rounded-[var(--radius-pill)] bg-[var(--status-reopened-bg)] px-3 py-1 text-[var(--status-reopened-fg)]">
          <span className="font-mono-num">{reviewCount}</span> flagged for review
        </span>
        <span className="rounded-[var(--radius-pill)] bg-[var(--surface-subtle)] px-3 py-1 text-[var(--text)]">
          <span className="font-mono-num">{hiddenCount}</span> hidden
        </span>
      </div>

      {feedback && (
        <p
          role="status"
          className="rounded-[var(--radius-md)] bg-[var(--status-resolved-bg)] px-4 py-3 text-[var(--text-sm)] font-medium text-[var(--status-resolved-fg)]"
        >
          {feedback}
        </p>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-4 py-3 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Unban by email */}
      <section className="surface-card flex flex-col gap-3 p-5">
        <h2 className="text-[var(--text-h2)] font-bold">Unban by email</h2>
        <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
          Removes an email from the blocked list and unbans any matching profile.
        </p>
        <form
          onSubmit={handleUnban}
          className="flex flex-col gap-3 sm:flex-row sm:items-end"
        >
          <div className="flex-1">
            <Field
              id="unban-email"
              type="email"
              label="Email address"
              placeholder="student@rcciit.edu.in"
              required
              value={unbanEmail}
              onChange={(e) => setUnbanEmail(e.target.value)}
            />
          </div>
          <Button
            type="submit"
            variant="secondary"
            disabled={busyKey !== null}
          >
            <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{busyKey === "unban" ? "Unbanning..." : "Unban email"}</span>
          </Button>
        </form>
      </section>

      {/* Issues moderation list */}
      <section aria-label="All issues" className="flex flex-col gap-3">
        <h2 className="text-[var(--text-h2)] font-bold">
          Issues ({initialIssues.length})
        </h2>

        {initialIssues.length === 0 ? (
          <p className="surface-card p-6 text-[var(--text-sm)] text-[var(--text-muted)]">
            No issues found.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {initialIssues.map((issue) => (
              <article
                key={issue.id}
                className={`surface-card flex flex-col gap-3 p-4 sm:p-5 ${
                  issue.adminReview
                    ? "ring-2 ring-[var(--status-reopened-fg)]/50"
                    : ""
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={issue.status} />
                  <span className="rounded-[var(--radius-pill)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[var(--text-xs)] font-medium text-[var(--text-muted)]">
                    {issue.department}
                  </span>
                  {issue.adminReview && (
                    <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--status-reopened-bg)] px-2.5 py-1 text-[var(--text-xs)] font-semibold text-[var(--status-reopened-fg)]">
                      <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Second reopen review</span>
                    </span>
                  )}
                  {issue.hidden && (
                    <span className="inline-flex items-center gap-1 rounded-[var(--radius-pill)] bg-[var(--surface-strong)] px-2.5 py-1 text-[var(--text-xs)] font-semibold text-[var(--text)]">
                      <EyeOff className="h-3 w-3 shrink-0" aria-hidden="true" />
                      <span>Hidden from board</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <h3 className="text-[var(--text-h3)] font-bold">
                    {issue.category} — {issue.block}, {issue.floor}, {issue.room}
                  </h3>
                  {issue.description && (
                    <p className="text-[var(--text-sm)] text-[var(--text)]">
                      {issue.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[var(--text-xs)] text-[var(--text-muted)]">
                    <span className="font-mono-num">
                      {formatLocalDate(issue.createdAt)}
                    </span>
                    <span>
                      Reporter:{" "}
                      {issue.reporterId ? (
                        <>
                          <strong>{issue.reporterName ?? "student"}</strong>
                          {issue.reporterBanned ? " (banned)" : ""}
                        </>
                      ) : (
                        "deleted account (anonymized)"
                      )}
                    </span>
                    <Link
                      href={`/issue/${issue.id}`}
                      className="inline-flex items-center gap-1 font-semibold text-[var(--brand)] underline underline-offset-2"
                    >
                      <span>View</span>
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={busyKey !== null}
                    onClick={() => void handleToggleHide(issue)}
                  >
                    {issue.hidden ? (
                      <>
                        <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Unhide issue</span>
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Hide issue</span>
                      </>
                    )}
                  </Button>

                  {issue.reporterId && !issue.reporterBanned && (
                    <>
                      {confirmBanId === issue.id ? (
                        <>
                          <Button
                            size="sm"
                            disabled={busyKey !== null}
                            onClick={() => void handleBanUser(issue)}
                            className="bg-[var(--status-reopened-fg)] text-white hover:opacity-90"
                          >
                            <Ban className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Confirm ban</span>
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={busyKey !== null}
                            onClick={() => setConfirmBanId(null)}
                          >
                            Cancel
                          </Button>
                        </>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busyKey !== null}
                          onClick={() => setConfirmBanId(issue.id)}
                          className="text-[var(--status-reopened-fg)]"
                        >
                          <Ban className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Ban reporter</span>
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
