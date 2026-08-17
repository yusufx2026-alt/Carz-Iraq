import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  markAllNotificationsRead,
  markNotificationRead,
  markSelectedNotificationsRead,
} from '@/services/notifications.service';

export function useNotificationMutations() {
  const queryClient = useQueryClient();

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });

  const markRead = useMutation({ mutationFn: markNotificationRead, onSuccess: invalidate });
  const markAllRead = useMutation({ mutationFn: markAllNotificationsRead, onSuccess: invalidate });
  const markSelectedRead = useMutation({
    mutationFn: markSelectedNotificationsRead,
    onSuccess: invalidate,
  });

  return { markRead, markAllRead, markSelectedRead };
}
