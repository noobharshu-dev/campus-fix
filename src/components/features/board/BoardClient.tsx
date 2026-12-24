"use client";

import { RefreshCw } from "lucide-react";
import { useMemo, useState } from "react";
import { PublicBoardList } from "@/components/features/board/PublicBoardList";
import { Button } from "@/components/ui/Button";
import { useBoardIssues } from "@/hooks/useBoardIssues";
import {
  CLIENT_BOARD_PAGE_SIZE,
  fetchPublicIssuesClient,
} from "@/lib/api/issuesClient";
import { toUserMessage } from "@/lib/errors";
import type {
  BoardFilters,
  Department,
  IssueStatus,
  PublicIssue,
} from "@/types/database";

const STATUS_FILTERS: { value: IssueStatus | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "reported", label: "Reported" },
  { value: "in_progress", label: "In progress" },
  { value: "done", label: "Waiting" },
  { value: "resolved", label: "Verified" },
  { value: "reopened", label: "Disputed" },
  { value: "auto_closed", label: "Not verified" },
];

export interface BoardClientProps {
  initialIssues: PublicIssue[];
  initialError: string | null;
  departments: Department[];
}

/**
 * Interactive public board with status & department filters, pagination,
 * and 30-second visible-tab polling via TanStack Query.
 */
export function BoardClient({
  initialIssues,
  initialError,
  departments,
}: BoardClientProps) {
  const [filters, setFilters] = useState<BoardFilters>({
    status: "all",
    departmentId: "all",
  });
  const [extraIssues, setExtraIssues] = useState<PublicIssue[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(
    initialIssues.length === CLIENT_BOARD_PAGE_SIZE
  );

  const {
    data: firstPage,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useBoardIssues(filters, initialError ? undefined : initialIssues);

  const combinedIssues = useMemo(() => {
    const base = firstPage ?? [];
    if (extraIssues.length === 0) return base;
    const seen = new Set(base.map((i) => i.id));
    const merged = [...base];
    for (const item of extraIssues) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        merged.push(item);
      }
    }
    return merged;
  }, [firstPage, extraIssues]);

  const effectiveError = initialError
    ? initialError
    : error
      ? toUserMessage(error)
      : null;

  function applyFilters(next: BoardFilters) {
    setFilters(next);
    setExtraIssues([]);
    setLoadMoreError(null);
    setHasMore(true);
  }

  async function handleLoadMore() {
    if (loadingMore) return;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const nextPage = await fetchPublicIssuesClient(
        filters,
        CLIENT_BOARD_PAGE_SIZE,
        combinedIssues.length
      );
      setExtraIssues((prev) => [...prev, ...nextPage]);
      if (nextPage.length < CLIENT_BOARD_PAGE_SIZE) {
        setHasMore(false);
      }
    } catch (err) {
      setLoadMoreError(toUserMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }

  const canLoadMore =
    !effectiveError &&
    !isLoading &&
    hasMore &&
    (firstPage?.length ?? 0) === CLIENT_BOARD_PAGE_SIZE;

  return (
    <div className="flex flex-col gap-5">
      {/* Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div
          role="group"
          aria-label="Filter by status"
          className="-mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:overflow-visible md:px-0 md:pb-0"
        >
          {STATUS_FILTERS.map((opt) => {
            const active = filters.status === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => applyFilters({ ...filters, status: opt.value })}
                className={`min-h-[var(--tap-min)] shrink-0 whitespace-nowrap rounded-[var(--radius-pill)] px-3.5 py-2 text-[var(--text-sm)] font-semibold transition-colors duration-[var(--duration-fast)] ${
                  active
                    ? "bg-[var(--brand)] text-[var(--text-inverse)] shadow-[var(--shadow-sm)]"
                    : "bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--surface-strong)]"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="department-filter" className="sr-only">
            Filter by department
          </label>
          <select
            id="department-filter"
            value={filters.departmentId}
            onChange={(e) =>
              applyFilters({ ...filters, departmentId: e.target.value })
            }
            className="min-h-[var(--tap-min)] flex-1 rounded-[var(--radius-md)] border border-[var(--border-strong)] bg-[var(--surface)] px-3 py-2 text-[var(--text-sm)] font-medium text-[var(--text)] md:flex-initial"
          >
            <option value="all">All departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Refresh board"
            title="Refresh board (auto-refreshes every 30s)"
            className="inline-flex min-h-[var(--tap-min)] min-w-[var(--tap-min)] items-center justify-center rounded-[var(--radius-md)] bg-[var(--surface-subtle)] text-[var(--text)] hover:bg-[var(--surface-strong)] disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Loading skeleton when switching filters */}
      {isLoading && !effectiveError ? (
        <div
          aria-live="polite"
          className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5"
        >
          <div className="h-72 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
          <div className="h-72 w-full animate-pulse rounded-[var(--radius-lg)] bg-[var(--surface-subtle)]" />
        </div>
      ) : (
        <PublicBoardList issues={combinedIssues} errorMessage={effectiveError} />
      )}

      {loadMoreError && (
        <p
          role="alert"
          className="rounded-[var(--radius-md)] bg-[var(--status-reopened-bg)] px-3.5 py-2.5 text-[var(--text-sm)] font-medium text-[var(--status-reopened-fg)]"
        >
          {loadMoreError}
        </p>
      )}

      {canLoadMore && (
        <div className="flex justify-center pt-2">
          <Button
            variant="secondary"
            disabled={loadingMore}
            onClick={() => void handleLoadMore()}
          >
            {loadingMore ? "Loading more..." : "Load more issues"}
          </Button>
        </div>
      )}
    </div>
  );
}
