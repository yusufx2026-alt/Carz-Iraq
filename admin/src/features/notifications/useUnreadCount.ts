import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getUnreadCount } from '@/services/notifications.service';
import { useAuth } from '@/features/auth/useAuth';

/**
 * The single shared unread-count query -- the header badge and the
 * Notifications page both call this same hook, so they hit the same
 * React Query cache entry rather than each issuing their own request
 * (Prompt 22 §8). useNotificationRealtime() invalidates this key on every
 * new INSERT, so it stays live without polling.
 */
export function useUnreadCount() {
  const { isAuthenticated } = useAuth();
  return useQuery({
    queryKey: queryKeys.notifications.unreadCount(),
    queryFn: getUnreadCount,
    enabled: isAuthenticated,
    staleTime: 30 * 1000,
  });
}
