import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as notificationsService from '@/services/notifications.service';
<<<<<<< HEAD

export function useNotifications(profileId: string | null) {
  return useQuery({
    queryKey: profileId ? queryKeys.notifications.list(profileId) : queryKeys.notifications.all(),
    queryFn: () =>
      profileId ? notificationsService.listNotifications(profileId) : Promise.resolve([]),
=======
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

export function useNotifications(profileId: string | null, category: NotificationCategory) {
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    enabled: !!profileId,
  });
}

<<<<<<< HEAD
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
=======
export function useMarkNotificationRead() {
  return useMutation({
    mutationFn: (notificationId: string) =>
      notificationsService.markNotificationRead(notificationId),
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    },
  });
}

<<<<<<< HEAD
export function useMarkAllNotificationsAsRead() {
  return useMutation({
    mutationFn: (profileId: string) =>
      notificationsService.markAllNotificationsAsRead(profileId),
=======
export function useMarkAllNotificationsRead(profileId: string | null) {
  return useMutation({
    mutationFn: () => notificationsService.markAllNotificationsRead(profileId as string),
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    },
  });
}
