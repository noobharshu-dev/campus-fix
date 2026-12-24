"use client";

import { useQueryClient } from "@tanstack/react-query";
import { CircleAlert, Inbox, RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { HodIssueCard } from "@/components/features/hod/HodIssueCard";
import { useHodQueue } from "@/hooks/useHodQueue";
import { toUserMessage } from "@/lib/errors";
import type { Department, HodQueueIssue } from "@/types/database";

type QueueTab = "open" | "waiting";

export interface HodQueueClientProps {
  initialIssues: HodQueueIssue[];
  initialError: string | null;
  lockedDepartmentId: string | null;
  departmentName: string | null;
  departments: Department[];
  isAdmin: boolean;
}

/**
 * Single-screen tap-friendly HOD department queue.
 * Disputed (reopened) issues are pinned on top, then sorted by report count descending.
 */
export function HodQueueClient({
  initialIssues,
  initialError,
  lockedDepartmentId,
  departmentName,
  departments,
  isAdmin,
}: HodQueueClientProps) {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<QueueTab>("open");
  const [adminDeptId, setAdminDeptId] = useState<string>("all");

  const activeDepartmentId = isAdmin
    ? adminDeptId === "all"
      ? null
      : adminDeptId
    : lockedDepartmentId;

  const isInitialDepartment = isAdmin
    ? adminDeptId === "all"
    : activeDepartmentId === lockedDepartmentId;

  const {
    data: issues = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useHodQueue(
    activeDepartmentId,
    initialError ? undefined : initialIssues,
    isInitialDepartment
  );

  const openIssues = useMemo(
    () => issues.filter((issue) => issue.status !== "done"),
    [issues]
  );
  const waitingIssues = useMemo(
    () => issues.filter((issue) => issue.status === "done"),
    [issues]
  );
  const disputedCount = useMemo(
    () => openIssues.filter((issue) => issue.status === "reopened").length,
    [openIssues]
  );

  const visibleIssues = tab === "open" ? openIssues : waitingIssues;
  const effectiveError = initialError
    ? initialError
    : error
      ? toUserMessage(error)
      : null;

  async function handleUpdated() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["hod-queue"] }),
      queryClient.invalidateQueries({ queryKey: ["public-issues"] }),
    ]);
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header summary */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-[var(--text-h1)] font-bold">
            {isAdmin
              ? "Department queues"
              : departmentName
                ? `${departmentName} queue`
                : "Department queue"}
          </h1>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            Disputed issues stay pinned on top, followed by highest student
            report count.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && departments.length > 0 && (
            <>
              <label htmlFor="hod-dept-filter" className="sr-only">
                Filter by department
              </label>
              <select
                id="hod-dept-filter"
                value={adminDeptId}
                onChange={(e) => setAdminDeptId(e.target.value)}
                className="min-h-[var(--tap-min)] rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--text-sm)] font-medium text-[var(--text)]"
              >
                <option value="all">All departments</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </>
          )}

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh queue"
            title="Refresh queue (auto-updates every 30s)"
            className="inline-flex min-h-[var(--tap-min)] min-w-[var(--tap-min)] items-center justify-center rounded-[var(--radius-md)] bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--surface-strong)] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Queue tabs */}
      <div
        role="tablist"
        aria-label="Queue sections"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "open"}
          onClick={() => setTab("open")}
          className={`inline-flex min-h-[var(--tap-min)] items-center gap-2 whitespace-nowrap rounded-[var(--radius-pill)] px-4 py-2 text-[var(--text-sm)] font-semibold ${
            tab === "open"
              ? "bg-[var(--brand)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)]"
              : "bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--surface-strong)]"
          }`}
        >
          <span>Open</span>
          <span className="font-mono-num">{openIssues.length}</span>
          {disputedCount > 0 && (
            <span className="rounded-[var(--radius-pill)] bg-[var(--status-reopened-bg)] px-2 py-0.5 text-[var(--text-xs)] font-bold text-[var(--status-reopened-fg)]">
              <span className="font-mono-num">{disputedCount}</span> disputed
            </span>
          )}
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={tab === "waiting"}
          onClick={() => setTab("waiting")}
          className={`inline-flex min-h-[var(--tap-min)] items-center gap-2 whitespace-nowrap rounded-[var(--radius-pill)] px-4 py-2 text-[var(--text-sm)] font-semibold ${
            tab === "waiting"
              ? "bg-[var(--brand)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)]"
              : "bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--surface-strong)]"
          }`}
        >
          <span>Waiting confirmation</span>
          <span className="font-mono-num">{waitingIssues.length}</span>
        </button>
      </div>

      {/* Content */}
      {effectiveError ? (
        <section
          role="alert"
          className="surface-card flex flex-col items-start gap-2 p-6"
        >
          <div className="flex items-center gap-2 text-[var(--status-reopened-fg)]">
            <CircleAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            <h2 className="text-[var(--text-h3)] font-bold">
              Could not load queue
            </h2>
          </div>
          <p className="text-[var(--text-sm)] text-[var(--text-muted)]">
            {effectiveError}
          </p>
        </section>
      ) : isLoading ? (
        <div className="flex flex-col gap-4">
          <div className="h-44 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
          <div className="h-44 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
        </div>
      ) : visibleIssues.length === 0 ? (
        <section className="surface-card flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
          <Inbox className="h-8 w-8 text-[var(--brand)]" aria-hidden="true" />
          <h2 className="text-[var(--text-h2)] font-bold">
            {tab === "open"
              ? "No open issues right now"
              : "Nothing waiting for confirmation"}
          </h2>
          <p className="max-w-md text-[var(--text-sm)] text-[var(--text-muted)]">
            {tab === "open"
              ? "All reported issues in this queue are handled."
              : "Issues marked done will appear here for 3 days while reporters confirm."}
          </p>
        </section>
      ) : (
        <div className="flex flex-col gap-4">
          {visibleIssues.map((issue) => (
            <HodIssueCard
              key={issue.id}
              issue={issue}
              onUpdated={handleUpdated}
            />
          ))}
        </div>
      )}
    </div>
  );
}
