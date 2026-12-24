import { isSupabaseConfigured } from "@/lib/config/env";
import { createClient as createServerClient } from "@/lib/supabase/server";
import type { CurrentUserSummary, ProfileRow } from "@/types/database";

/**
 * Reads the currently signed-in user and their role from public.profiles on the server.
 * Returns null if logged out or Supabase env vars are not configured yet.
 * Queries: auth.getUser(), profiles.
 */
export async function getCurrentUserSummary(): Promise<CurrentUserSummary | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  try {
    const supabase = await createServerClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return null;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, role, display_name, department_id, banned, created_at")
      .eq("id", user.id)
      .maybeSingle<ProfileRow>();

    const email = user.email ?? "";
    const fallbackName = email ? email.split("@")[0] : "Student";

    return {
      id: user.id,
      email,
      role: profile?.role ?? "student",
      displayName: profile?.display_name ?? fallbackName,
      departmentId: profile?.department_id ?? null,
    };
  } catch {
    return null;
  }
}
