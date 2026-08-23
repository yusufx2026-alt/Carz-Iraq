import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as notificationsService from '@/services/notifications.service';
import { CATEGORY_TYPES, type NotificationCategory } from '@/services/notifications.service';
import {
  useNotificationPreferencesStore,
  type ToggleableNotificationCategory,
} from '@/stores/notificationPreferencesStore';
import type { NotificationTypeEnum } from '@/types/database.types';
import type { Notification } from '@/types/notification';

/** The types NOT muted via notificationPreferencesStore -- only meaningful for the "all" feed/badge; a category's own tab always shows its own notifications regardless (see the store's own doc comment). */
function useEnabledNotificationTypes(): NotificationTypeEnum[] {
  const disabledCategories = useNotificationPreferencesStore((state) => state.disabledCategories);
  return Object.entries(CATEGORY_TYPES)
    .filter(
      ([category]) => !disabledCategories.includes(category as ToggleableNotificationCategory),
    )
    .flatMap(([, types]) => types);
}

export function useNotifications(profileId: string | null, category: NotificationCategory = 'all') {
  const enabledTypes = useEnabledNotificationTypes();

  return useQuery({
    queryKey: queryKeys.notifications.list(category),
    queryFn: () => notificationsService.listNotifications(profileId as string, category),
    enabled: !!profileId,
    select: (notifications: Notification[]) =>
      category === 'all'
        ? notifications.filter((notification) => enabledTypes.includes(notification.type))
        : notifications,
  });
}

/** Shared by the header bell badge and the Notification Center screen -- one query, one cache entry. */
export function useUnreadNotificationCount(profileId: string | null) {
  const disabledCategories = useNotificationPreferencesStore((state) => state.disabledCategories);
  const enabledTypes = useEnabledNotificationTypes();

  return useQuery({
    queryKey: queryKeys.notifications.unreadCount(disabledCategories.join(',')),
    queryFn: () => notificationsService.getUnreadCount(profileId as string, enabledTypes),
    enabled: !!profileId,
  });
}

export const useUnreadNotificationsCount = useUnreadNotificationCount;

export function useMarkNotificationRead() {
  return useMutation({
    mutationFn: (notificationId: string) =>
      notificationsService.markNotificationRead(notificationId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    },
  });
}

export const useMarkNotificationAsRead = useMarkNotificationRead;

export function useMarkAllNotificationsRead(profileId?: string | null) {
  return useMutation({
    mutationFn: (explicitProfileId?: string) => {
      const pid = explicitProfileId ?? profileId;
      return notificationsService.markAllNotificationsRead(pid as string);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    },
  });
}

export const useMarkAllNotificationsAsRead = useMarkAllNotificationsRead;
