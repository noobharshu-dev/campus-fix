import {
  ISSUE_EVENT_SELECT,
  ISSUE_PHOTOS_BUCKET,
  PUBLIC_ISSUE_PHOTO_SELECT,
  PUBLIC_ISSUE_SELECT,
  assembleHodQueueIssues,
} from "@/lib/api/mappers";
import { AppError, toAppError } from "@/lib/errors";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type {
  HodQueueIssue,
  IssueEventRow,
  PublicIssuePhotoRow,
  PublicIssueRow,
} from "@/types/database";

const HOD_QUEUE_STATUSES = ["reopened", "reported", "in_progress", "done"];

/**
 * Fetches the HOD department queue from the browser (used by TanStack Query on /hod).
 * Uses public_issues and public_issue_photos, plus hod_note events readable under RLS.
 * Queries: public_issues, public_issue_photos, issue_events.
 */
export async function fetchHodQueueIssuesClient(
  departmentId: string | null
): Promise<HodQueueIssue[]> {
  try {
    const supabase = createBrowserClient();

    let query = supabase
      .from("public_issues")
      .select(PUBLIC_ISSUE_SELECT)
      .in("status", HOD_QUEUE_STATUSES)
      .order("report_count", { ascending: false })
      .order("created_at", { ascending: true })
      .limit(100);

    if (departmentId) {
      query = query.eq("department_id", departmentId);
    }

    const { data: issueRows, error: issuesError } = await query;
    if (issuesError) throw toAppError(issuesError);

    const rows = (issueRows ?? []) as PublicIssueRow[];
    if (rows.length === 0) return [];

    const issueIds = rows.map((row) => row.id);

    const [{ data: photoRows, error: photosError }, { data: eventRows }] =
      await Promise.all([
        supabase
          .from("public_issue_photos")
          .select(PUBLIC_ISSUE_PHOTO_SELECT)
          .in("issue_id", issueIds)
          .order("created_at", { ascending: true }),
        supabase
          .from("issue_events")
          .select(ISSUE_EVENT_SELECT)
          .in("issue_id", issueIds)
          .eq("event", "hod_note")
          .order("created_at", { ascending: true }),
      ]);

    if (photosError) throw toAppError(photosError);

    return assembleHodQueueIssues(
      rows,
      (photoRows ?? []) as PublicIssuePhotoRow[],
      (eventRows ?? []) as IssueEventRow[],
      (path) =>
        supabase.storage.from(ISSUE_PHOTOS_BUCKET).getPublicUrl(path).data
          .publicUrl
    );
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Marks an issue as in progress for the HOD's department.
 * Calls: rpc("mark_in_progress", { p_issue_id, p_handled_by }).
 */
export async function markInProgress(
  issueId: string,
  handledBy?: string | null
): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.rpc("mark_in_progress", {
      p_issue_id: issueId,
      p_handled_by: handledBy?.trim() || null,
    });
    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Marks an issue as done, starting the 3-day reporter confirmation window.
 * Live-camera photo path is optional.
 * Calls: rpc("mark_done", { p_issue_id, p_photo_path, p_handled_by }).
 */
export async function markDone(params: {
  issueId: string;
  photoPath?: string | null;
  handledBy?: string | null;
}): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.rpc("mark_done", {
      p_issue_id: params.issueId,
      p_photo_path: params.photoPath ?? null,
      p_handled_by: params.handledBy?.trim() || null,
    });
    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Adds a short department reply note on a disputed (reopened) issue.
 * Calls: rpc("hod_reply", { p_issue_id, p_note }).
 */
export async function hodReply(issueId: string, note: string): Promise<void> {
  const trimmed = note.trim();
  if (!trimmed || trimmed.length > 500) {
    throw new AppError(
      "VALIDATION",
      "Please write a short reply between 1 and 500 characters."
    );
  }

  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.rpc("hod_reply", {
      p_issue_id: issueId,
      p_note: trimmed,
    });
    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}
