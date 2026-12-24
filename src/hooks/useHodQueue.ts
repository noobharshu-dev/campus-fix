"use client";

import { useQuery } from "@tanstack/react-query";
import { fetchHodQueueIssuesClient } from "@/lib/api/hodClient";
import type { HodQueueIssue } from "@/types/database";

const HOD_REFETCH_INTERVAL_MS = 30_000;

/**
 * Fetches and polls the HOD department queue every 30 seconds while visible.
 */
export function useHodQueue(
  departmentId: string | null,
  initialData?: HodQueueIssue[],
  isInitialDepartment = true
) {
  return useQuery({
    queryKey: ["hod-queue", departmentId ?? "all"],
    queryFn: () => fetchHodQueueIssuesClient(departmentId),
    initialData: isInitialDepartment ? initialData : undefined,
    refetchInterval: HOD_REFETCH_INTERVAL_MS,
    refetchIntervalInBackground: false,
  });
}
