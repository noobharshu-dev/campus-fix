"use client";

import { useQuery } from "@tanstack/react-query";
import { findSimilarOpenIssues } from "@/lib/api/issuesClient";

/**
 * Fetches open issues at the same location and category to help prevent duplicates.
 */
export function useSimilarIssues(locationId: string, categoryId: string) {
  return useQuery({
    queryKey: ["similar-open-issues", locationId, categoryId],
    queryFn: () => findSimilarOpenIssues(locationId, categoryId),
    enabled: Boolean(locationId && categoryId),
    staleTime: 10_000,
  });
}
