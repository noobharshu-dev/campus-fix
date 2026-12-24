import {
  ISSUE_EVENT_SELECT,
  ISSUE_PHOTOS_BUCKET,
  PUBLIC_ISSUE_PHOTO_SELECT,
  PUBLIC_ISSUE_SELECT,
  assembleHodQueueIssues,
} from "@/lib/api/mappers";
import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError, toAppError } from "@/lib/errors";
import { createClient as createServerClient } from "@/lib/supabase/server";
import type {
  HodQueueIssue,
  IssueEventRow,
  PublicIssuePhotoRow,
  PublicIssueRow,
} from "@/types/database";

const HOD_QUEUE_STATUSES = ["reopened", "reported", "in_progress", "done"];

/**
 * Fetches issues for the HOD queue on the server using public_issues and public_issue_photos,
 * plus hod_note events (readable by the department's HOD and admins under RLS).
 * When departmentId is provided, strictly filters to that department.
 * Sorted with disputed (reopened) pinned on top, then report_count desc, then oldest first.
 * Queries: public_issues, public_issue_photos, issue_events.
 */
export async function listHodQueueIssuesServer(
  departmentId: string | null
): Promise<HodQueueIssue[]> {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      "CONFIG_MISSING",
      "The app is not connected to Supabase yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
    );
  }

  try {
    const supabase = await createServerClient();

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
