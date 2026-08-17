import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { useAuth } from '@/features/auth/useAuth';
import { queryKeys } from '@/lib/queryKeys';
import { subscribeToOwnNotifications } from '@/services/notifications.service';

/**
 * Mounted once (AppLayout), not per-page -- a single Realtime channel for
 * the whole authenticated session, matching the "avoid polling, avoid a
 * query per page" principle already applied to the unread count itself
 * (Prompt 22 §9). A new row invalidates the same queries the mutations do,
 * so the badge and any open notification list pick it up without a manual
 * refetch.
 */
export function useNotificationRealtime() {
  const { userId, isAuthenticated } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    const unsubscribe = subscribeToOwnNotifications(userId, () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    });

    return unsubscribe;
  }, [isAuthenticated, userId, queryClient]);
}
