import { toAppError } from "@/lib/errors";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type { NotificationItem, NotificationRow } from "@/types/database";

function mapNotificationRow(row: NotificationRow): NotificationItem {
  return {
    id: row.id,
    issueId: row.issue_id,
    message: row.message,
    read: row.read,
    createdAt: row.created_at,
  };
}

/**
 * Confirms an issue is fixed with a live-camera photo (reporter only).
 * Calls: rpc("confirm_fixed", { p_issue_id, p_photo_path }).
 */
export async function confirmFixed(
  issueId: string,
  photoPath: string
): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.rpc("confirm_fixed", {
      p_issue_id: issueId,
      p_photo_path: photoPath,
    });
    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Reopens a done or auto-closed issue as disputed with a live-camera photo (reporter only).
 * Calls: rpc("reopen_issue", { p_issue_id, p_photo_path }).
 */
export async function reopenIssue(
  issueId: string,
  photoPath: string
): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.rpc("reopen_issue", {
      p_issue_id: issueId,
      p_photo_path: photoPath,
    });
    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Fetches the signed-in user's notifications from the browser (newest first).
 * Queries: public.notifications.
 */
export async function fetchNotificationsClient(
  userId: string
): Promise<NotificationItem[]> {
  try {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("notifications")
      .select("id, user_id, issue_id, message, read, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) throw toAppError(error);
    return ((data ?? []) as NotificationRow[]).map(mapNotificationRow);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Marks a single notification as read (only the `read` column is updatable per schema.sql).
 * Updates: public.notifications.read.
 */
export async function markNotificationRead(
  notificationId: string
): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("id", notificationId);

    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Marks all unread notifications for the signed-in user as read.
 * Updates: public.notifications.read.
 */
export async function markAllNotificationsRead(userId: string): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase
      .from("notifications")
      .update({ read: true })
      .eq("user_id", userId)
      .eq("read", false);

    if (error) throw toAppError(error);
  } catch (error) {
    throw toAppError(error);
  }
}

/**
 * Subscribes to live INSERT and UPDATE events on public.notifications for the given user
 * via Supabase Realtime. Returns an unsubscribe cleanup function.
 */
export function subscribeToNotifications(
  userId: string,
  callbacks: {
    onInsert: (item: NotificationItem) => void;
    onUpdate: (item: NotificationItem) => void;
  }
): () => void {
  const supabase = createBrowserClient();
  const channelName = `notifications-${userId}-${crypto.randomUUID()}`;
  const channel = supabase
    .channel(channelName)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        callbacks.onInsert(mapNotificationRow(payload.new as NotificationRow));
      }
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        callbacks.onUpdate(mapNotificationRow(payload.new as NotificationRow));
      }
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

/**
 * Calls the server-only `delete-account` Supabase Edge Function to remove
 * the caller's uploaded photos and delete their auth account, then signs out.
 * Calls: functions.invoke("delete-account").
 */
export async function deleteMyAccount(): Promise<void> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.functions.invoke("delete-account", {
      method: "POST",
    });
    if (error) throw toAppError(error);
    await supabase.auth.signOut();
  } catch (error) {
    throw toAppError(error);
  }
}
