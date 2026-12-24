import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError, toAppError } from "@/lib/errors";
import { createClient as createServerClient } from "@/lib/supabase/server";
import type {
  IssueStatus,
  MyReportItem,
  NotificationItem,
  NotificationRow,
} from "@/types/database";

interface RawMyIssueRow {
  id: string;
  description: string | null;
  status: IssueStatus;
  handled_by: string | null;
  reopen_count: number;
  created_at: string;
  done_at: string | null;
  auto_close_at: string | null;
  closed_at: string | null;
  categories: { name: string } | { name: string }[] | null;
  locations:
    | { block: string; floor: string; room: string }
    | { block: string; floor: string; room: string }[]
    | null;
  departments: { name: string } | { name: string }[] | null;
}

function unwrapOne<T>(value: T | T[] | null | undefined): T | null {
  if (!value) return null;
  return Array.isArray(value) ? value[0] ?? null : value;
}

function computeDaysOpen(createdAt: string, closedAt: string | null): number {
  const start = new Date(createdAt).getTime();
  const end = closedAt ? new Date(closedAt).getTime() : Date.now();
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.max(0, Math.floor((end - start) / 86_400_000));
}

/**
 * Fetches the signed-in user's own reported issues from public.issues (RLS scoped).
 * Filters explicitly by reporter_id = userId so HOD/admin accounts see only their own reports.
 * Queries: public.issues (joined with categories, locations, departments).
 */
export async function listMyReportsServer(
  userId: string
): Promise<MyReportItem[]> {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      "CONFIG_MISSING",
      "The app is not connected to Supabase yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
    );
  }

  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from("issues")
      .select(
        "id, description, status, handled_by, reopen_count, created_at, done_at, auto_close_at, closed_at, categories(name), locations(block, floor, room), departments(name)"
      )
      .eq("reporter_id", userId)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw toAppError(error);

    return ((data ?? []) as RawMyIssueRow[]).map((row) => {
      const cat = unwrapOne(row.categories);
      const loc = unwrapOne(row.locations);
      const dept = unwrapOne(row.departments);

      return {
        id: row.id,
        category: cat?.name ?? "Issue",
        block: loc?.block ?? "",
        floor: loc?.floor ?? "",
        room: loc?.room ?? "",
        department: dept?.name ?? "",
        description: row.description,
        status: row.status,
        handledBy: row.handled_by,
        reopenCount: row.reopen_count,
        createdAt: row.created_at,
        doneAt: row.done_at,
        autoCloseAt: row.auto_close_at,
        closedAt: row.closed_at,
        daysOpen: computeDaysOpen(row.created_at, row.closed_at),
      };
    });
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Fetches the signed-in user's notifications on the server (newest first).
 * Queries: public.notifications.
 */
export async function listNotificationsServer(
  userId: string
): Promise<NotificationItem[]> {
  if (!isSupabaseConfigured()) {
    return [];
  }

  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from("notifications")
      .select("id, user_id, issue_id, message, read, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw toAppError(error);

    return ((data ?? []) as NotificationRow[]).map((row) => ({
      id: row.id,
      issueId: row.issue_id,
      message: row.message,
      read: row.read,
      createdAt: row.created_at,
    }));
  } catch (error) {
    throw toAppError(error);
  }
}
