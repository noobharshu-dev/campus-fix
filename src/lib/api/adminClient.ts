import { AppError, toAppError } from "@/lib/errors";
import { createClient as createBrowserClient } from "@/lib/supabase/client";

/**
 * Hides or unhides an issue on the public board (admin only).
 * Calls: rpc("hide_issue", { p_issue_id, p_hidden }).
 */
export async function hideIssue(
  issueId: string,
  hidden: boolean
): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.rpc("hide_issue", {
      p_issue_id: issueId,
      p_hidden: hidden,
    });
    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Bans a user account and blocks their email from registering again (admin only).
 * Calls: rpc("ban_user", { p_user_id }).
 */
export async function banUser(userId: string): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.rpc("ban_user", {
      p_user_id: userId,
    });
    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Unbans an email address (works even if the banned person deleted their account).
 * Calls: rpc("unban_user", { p_email }).
 */
export async function unbanUserByEmail(email: string): Promise<void> {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !trimmed.includes("@")) {
    throw new AppError("VALIDATION", "Please enter a valid email address.");
  }

  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.rpc("unban_user", {
      p_email: trimmed,
    });
    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}
