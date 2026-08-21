import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as notificationsService from '@/services/notifications.service';

export function useNotifications(profileId: string | null) {
  return useQuery({
    queryKey: profileId ? queryKeys.notifications.list(profileId) : queryKeys.notifications.all(),
    queryFn: () =>
      profileId ? notificationsService.listNotifications(profileId) : Promise.resolve([]),
    enabled: !!profileId,
  });
}

export function useUnreadNotificationsCount(profileId: string | null) {
  return useQuery({
    queryKey: profileId ? ['notifications', 'unread', profileId] : ['notifications', 'unread'],
    queryFn: () =>
      profileId ? notificationsService.getUnreadNotificationCount(profileId) : Promise.resolve(0),
    enabled: !!profileId,
    refetchInterval: 30000,
  });
}

export function useMarkNotificationAsRead() {
  return useMutation({
    mutationFn: (notificationId: string) =>
      notificationsService.markNotificationAsRead(notificationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    },
  });
}

export function useMarkAllNotificationsAsRead() {
  return useMutation({
    mutationFn: (profileId: string) =>
      notificationsService.markAllNotificationsAsRead(profileId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    },
  });
}
