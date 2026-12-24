"use client";

import { useQuery } from "@tanstack/react-query";
import {
  CLIENT_BOARD_PAGE_SIZE,
  fetchPublicIssuesClient,
} from "@/lib/api/issuesClient";
import type { BoardFilters, PublicIssue } from "@/types/database";

const BOARD_REFETCH_INTERVAL_MS = 30_000;

/**
 * Fetches and polls the public board every 30 seconds while the tab is visible.
 */
export function useBoardIssues(
  filters: BoardFilters,
  initialData?: PublicIssue[]
) {
  const isDefaultFilter =
    filters.status === "all" && filters.departmentId === "all";

  return useQuery({
    queryKey: ["public-issues", filters.status, filters.departmentId],
    queryFn: () =>
      fetchPublicIssuesClient(filters, CLIENT_BOARD_PAGE_SIZE, 0),
    initialData: isDefaultFilter ? initialData : undefined,
    refetchInterval: BOARD_REFETCH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}
