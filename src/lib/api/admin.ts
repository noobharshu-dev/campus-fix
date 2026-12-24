import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError, toAppError } from "@/lib/errors";
import { createClient as createServerClient } from "@/lib/supabase/server";
import type { AdminIssueItem, IssueStatus, ProfileRow } from "@/types/database";

interface RawAdminIssueRow {
  id: string;
  reporter_id: string | null;
  description: string | null;
  status: IssueStatus;
  reopen_count: number;
  admin_review: boolean;
  hidden: boolean;
  created_at: string;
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

/**
 * Fetches issues (including hidden and admin_review items) plus reporter profile metadata
 * for the admin moderation screen. Restricted to admin role by RLS.
 * Queries: public.issues, public.profiles.
 */
export async function listAdminIssuesServer(): Promise<AdminIssueItem[]> {
  if (!isSupabaseConfigured()) {
    throw new AppError(
      "CONFIG_MISSING",
      "The app is not connected to Supabase yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local."
    );
  }

  try {
    const supabase = await createServerClient();

    const [{ data: issueData, error: issueError }, { data: profileData }] =
      await Promise.all([
        supabase
          .from("issues")
          .select(
            "id, reporter_id, description, status, reopen_count, admin_review, hidden, created_at, categories(name), locations(block, floor, room), departments(name)"
          )
          .order("admin_review", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(100),
        supabase
          .from("profiles")
          .select("id, role, display_name, department_id, banned, created_at"),
      ]);

    if (issueError) throw toAppError(issueError);

    const profileMap = new Map<string, ProfileRow>();
    for (const p of (profileData ?? []) as ProfileRow[]) {
      profileMap.set(p.id, p);
    }

    return ((issueData ?? []) as RawAdminIssueRow[]).map((row) => {
      const cat = unwrapOne(row.categories);
      const loc = unwrapOne(row.locations);
      const dept = unwrapOne(row.departments);
      const reporter = row.reporter_id
        ? profileMap.get(row.reporter_id)
        : undefined;

      return {
        id: row.id,
        category: cat?.name ?? "Issue",
        block: loc?.block ?? "",
        floor: loc?.floor ?? "",
        room: loc?.room ?? "",
        department: dept?.name ?? "",
        description: row.description,
        status: row.status,
        reopenCount: row.reopen_count,
        adminReview: row.admin_review,
        hidden: row.hidden,
        reporterId: row.reporter_id,
        reporterName: reporter?.display_name ?? null,
        reporterBanned: Boolean(reporter?.banned),
        createdAt: row.created_at,
      };
    });
  } catch (error) {
    throw toAppError(error);
  }
}
