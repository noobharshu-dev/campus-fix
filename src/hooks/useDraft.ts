"use client";

import { useCallback, useEffect, useState } from "react";
import type { ReportDraft } from "@/types/database";

const DRAFT_STORAGE_KEY = "campusfix-report-draft-v1";

const EMPTY_DRAFT: ReportDraft = {
  photoDataUrl: null,
  photoSource: null,
  locationId: "",
  categoryId: "",
  description: "",
};

/**
 * Persists the /report form draft in sessionStorage so back navigation,
 * refresh, rotation, and login redirects never lose the user's report.
 */
export function useDraft() {
  const [draft, setDraft] = useState<ReportDraft>(EMPTY_DRAFT);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = window.sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ReportDraft>;
        // Hydrate draft from sessionStorage once on client mount.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDraft({
          photoDataUrl:
            typeof parsed.photoDataUrl === "string" ? parsed.photoDataUrl : null,
          photoSource:
            parsed.photoSource === "camera" || parsed.photoSource === "upload"
              ? parsed.photoSource
              : null,
          locationId:
            typeof parsed.locationId === "string" ? parsed.locationId : "",
          categoryId:
            typeof parsed.categoryId === "string" ? parsed.categoryId : "",
          description:
            typeof parsed.description === "string" ? parsed.description : "",
        });
      }
    } catch {
      // Corrupt or unavailable sessionStorage; start clean.
    } finally {
      setHydrated(true);
    }
  }, []);

  const persistDraft = useCallback((next: ReportDraft) => {
    try {
      window.sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage quota exceeded — keep state in memory so submission still works.
    }
  }, []);

  const updateDraft = useCallback(
    (patch: Partial<ReportDraft>) => {
      setDraft((prev) => {
        const next = { ...prev, ...patch };
        persistDraft(next);
        return next;
      });
    },
    [persistDraft]
  );

  const clearDraft = useCallback(() => {
    setDraft(EMPTY_DRAFT);
    try {
      window.sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors.
    }
  }, []);

  return { draft, hydrated, updateDraft, clearDraft };
}
