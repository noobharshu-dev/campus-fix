import {
  ISSUE_PHOTOS_BUCKET,
  PUBLIC_ISSUE_SELECT,
  mapPublicIssueRow,
  mapPublicIssueRows,
} from "@/lib/api/mappers";
import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError, toAppError } from "@/lib/errors";
import { createClient as createServerClient } from "@/lib/supabase/server";
import type {
  BoardFilters,
  IssueEvent,
  IssueEventRow,
  PublicIssue,
  PublicIssueDetail,
  PublicIssuePhoto,
  PublicIssuePhotoRow,
  PublicIssueRow,
} from "@/types/database";

export const BOARD_PAGE_SIZE = 20;

/**
 * Fetches a page of public issues and their report photos from the public views.
 * Never selects reporter_id or writes to any table.
 * Queries: public_issues, public_issue_photos.
 */
export async function listPublicIssues(
  filters: BoardFilters = { status: "all", departmentId: "all" },
  limit = BOARD_PAGE_SIZE,
  offset = 0
): Promise<PublicIssue[]> {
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
      .order("created_at", { ascending: false })
      .range(offset, offset + limit - 1);

    if (filters.status !== "all") {
      query = query.eq("status", filters.status);
    }
    if (filters.departmentId !== "all") {
      query = query.eq("department_id", filters.departmentId);
    }

    const { data: issueRows, error: issuesError } = await query;
    if (issuesError) throw toAppError(issuesError);

    const rows = (issueRows ?? []) as PublicIssueRow[];
    if (rows.length === 0) return [];

    const issueIds = rows.map((row) => row.id);
    const { data: photoRows, error: photosError } = await supabase
      .from("public_issue_photos")
      .select("id, issue_id, kind, source, storage_path, created_at")
      .in("issue_id", issueIds)
      .eq("kind", "report");

    if (photosError) throw toAppError(photosError);

    return mapPublicIssueRows(
      rows,
      (photoRows ?? []) as PublicIssuePhotoRow[],
      (path) =>
        supabase.storage.from(ISSUE_PHOTOS_BUCKET).getPublicUrl(path).data
          .publicUrl
    );
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Fetches a single public issue, all of its public photos, and its status history
 * (events are returned only if the signed-in user is allowed by RLS).
 * Queries: public_issues, public_issue_photos, issue_events (authenticated only).
 */
export async function getPublicIssueById(
  issueId: string
): Promise<PublicIssueDetail | null> {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      "CONFIG_MISSING",
      "The app is not connected to Supabase yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
    );
  }

  try {
    const supabase = await createServerClient();

    const { data: issueRow, error: issueError } = await supabase
      .from("public_issues")
      .select(PUBLIC_ISSUE_SELECT)
      .eq("id", issueId)
      .maybeSingle<PublicIssueRow>();

    if (issueError) throw toAppError(issueError);
    if (!issueRow) return null;

    const { data: photoRows, error: photosError } = await supabase
      .from("public_issue_photos")
      .select("id, issue_id, kind, source, storage_path, created_at")
      .eq("issue_id", issueId)
      .order("created_at", { ascending: true });

    if (photosError) throw toAppError(photosError);

    const getUrl = (path: string) =>
      supabase.storage.from(ISSUE_PHOTOS_BUCKET).getPublicUrl(path).data
        .publicUrl;

    const rawPhotos = (photoRows ?? []) as PublicIssuePhotoRow[];
    const photos: PublicIssuePhoto[] = rawPhotos.map((photo) => ({
      id: photo.id,
      issueId: photo.issue_id,
      kind: photo.kind,
      source: photo.source,
      url: getUrl(photo.storage_path),
      createdAt: photo.created_at,
    }));

    const reportPhotoRow = rawPhotos.find((p) => p.kind === "report");
    const issue = mapPublicIssueRow(issueRow, reportPhotoRow, getUrl);

    let events: IssueEvent[] = [];
    let canSeeEvents = false;
    let isReporter = false;
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const [{ data: eventRows }, { data: ownIssue }] = await Promise.all([
        supabase
          .from("issue_events")
          .select("id, issue_id, event, note, created_at")
          .eq("issue_id", issueId)
          .order("created_at", { ascending: true }),
        // Check ownership strictly on the server; only expose boolean isReporter.
        supabase
          .from("issues")
          .select("reporter_id")
          .eq("id", issueId)
          .maybeSingle<{ reporter_id: string | null }>(),
      ]);

      isReporter = Boolean(ownIssue && ownIssue.reporter_id === user.id);

      if (eventRows && eventRows.length > 0) {
        canSeeEvents = true;
        events = (eventRows as IssueEventRow[]).map((ev) => ({
          id: ev.id,
          issueId: ev.issue_id,
          event: ev.event,
          note: ev.note,
          createdAt: ev.created_at,
        }));
      }
    }

    return { issue, photos, events, canSeeEvents, isReporter };
  } catch (error) {
    throw toAppError(error);
  }
}
