"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import {
  fetchNotificationsClient,
  markAllNotificationsRead,
  markNotificationRead,
  subscribeToNotifications,
} from "@/lib/api/myClient";
import type { NotificationItem } from "@/types/database";

/**
 * Loads the signed-in user's notifications via TanStack Query and subscribes
 * to live INSERT/UPDATE events over Supabase Realtime.
 * Shares cache key ["notifications", userId] across NotificationBell and /my.
 */
export function useNotifications(
  userId: string | null,
  initialData?: NotificationItem[]
) {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => ["notifications", userId] as const, [userId]);

  const query = useQuery({
    queryKey,
    queryFn: () => fetchNotificationsClient(userId as string),
    enabled: Boolean(userId),
    initialData: userId ? initialData : undefined,
    staleTime: 30_000,
  });

  useEffect(() => {
    if (!userId) return;

    const unsubscribe = subscribeToNotifications(userId, {
      onInsert: (item) => {
        queryClient.setQueryData<NotificationItem[]>(queryKey, (prev) => {
          const existing = prev ?? [];
          if (existing.some((n) => n.id === item.id)) return existing;
          return [item, ...existing];
        });
      },
      onUpdate: (item) => {
        queryClient.setQueryData<NotificationItem[]>(queryKey, (prev) => {
          if (!prev) return [item];
          return prev.map((n) => (n.id === item.id ? item : n));
        });
      },
    });

    return unsubscribe;
  }, [userId, queryClient, queryKey]);

  const markReadMutation = useMutation({
    mutationFn: (notificationId: string) => markNotificationRead(notificationId),
    onSuccess: (_data, notificationId) => {
      queryClient.setQueryData<NotificationItem[]>(queryKey, (prev) =>
        (prev ?? []).map((n) =>
          n.id === notificationId ? { ...n, read: true } : n
        )
      );
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => markAllNotificationsRead(userId as string),
    onSuccess: () => {
      queryClient.setQueryData<NotificationItem[]>(queryKey, (prev) =>
        (prev ?? []).map((n) => ({ ...n, read: true }))
      );
    },
  });

  const notifications = query.data ?? [];
  const unreadCount = notifications.reduce(
    (count, n) => count + (n.read ? 0 : 1),
    0
  );

  return {
    notifications,
    unreadCount,
    isLoading: query.isLoading,
    error: query.error,
    refetch: query.refetch,
    markRead: markReadMutation.mutateAsync,
    markingId: markReadMutation.isPending
      ? markReadMutation.variables ?? null
      : null,
    markAllRead: markAllMutation.mutateAsync,
    markingAll: markAllMutation.isPending,
  };
}
