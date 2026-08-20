import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl } from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { NotificationItem } from '@/components/notifications/notification-item';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/useAuth';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
  useUnreadNotificationCount,
} from '@/features/notifications/useNotifications';
import { useThemeColor } from '@/hooks/useThemeColor';
import * as notificationsService from '@/services/notifications.service';
import type { NotificationCategory } from '@/services/notifications.service';
import type { Notification } from '@/types/notification';

/**
 * Mirrors app/(customer)/notifications.tsx exactly -- notifications.service.ts
 * and its hooks/components are role-agnostic (built for "any profile", see
 * Prompt 31 Phase I), so the dealer side needs its own route (a shared
 * screen-level component isn't this codebase's convention -- each role's
 * settings/profile/notifications screen is its own file even when
 * structurally identical) but no new service logic.
 */
export default function DealerNotificationsScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const [category, setCategory] = useState<NotificationCategory>('all');

  const notificationsQuery = useNotifications(userId, category);
  const { data: unreadCount = 0 } = useUnreadNotificationCount(userId);
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead(userId);
  const primary = useThemeColor('primary');

  const handlePress = (notification: Notification) => {
    if (!notification.is_read) markRead.mutate(notification.id);

    const destination = notificationsService.getNotificationDestination(notification);
    if (destination) router.push(destination);
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('notifications.title'),
          headerRight:
            unreadCount > 0
              ? () => (
                  <Button
                    label={t('notifications.markAllRead')}
                    variant="ghost"
                    size="sm"
                    onPress={() => markAllRead.mutate()}
                    loading={markAllRead.isPending}
                  />
                )
              : undefined,
        }}
      />

      <Tabs
        value={category}
        defaultValue="all"
        onValueChange={(v) => setCategory(v as NotificationCategory)}
      >
        <TabsList>
          <TabsTrigger value="all" label={t('notifications.tabs.all')} />
          <TabsTrigger value="messages" label={t('notifications.tabs.messages')} />
          <TabsTrigger value="appointments" label={t('notifications.tabs.appointments')} />
          <TabsTrigger value="carRequests" label={t('notifications.tabs.carRequests')} />
          <TabsTrigger value="system" label={t('notifications.tabs.system')} />
        </TabsList>
      </Tabs>

      <QueryBoundary
        query={notificationsQuery}
        isEmpty={(notifications) => notifications.length === 0}
        emptyTitle={t('notifications.empty.title')}
        emptyDescription={t('notifications.empty.description')}
      >
        {(notifications) => (
          <FlatList
            data={notifications}
            keyExtractor={(item) => item.id}
            contentContainerClassName="py-2"
            ItemSeparatorComponent={Separator}
            refreshControl={
              <RefreshControl
                refreshing={notificationsQuery.isRefetching}
                onRefresh={() => void notificationsQuery.refetch()}
                tintColor={primary}
              />
            }
            renderItem={({ item }) => (
              <NotificationItem notification={item} onPress={() => handlePress(item)} />
            )}
          />
        )}
      </QueryBoundary>
    </Screen>
  );
}
