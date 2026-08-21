import { Stack, router } from 'expo-router';
<<<<<<< HEAD
import {
  Bell,
  Calendar,
  CheckCheck,
  ChevronRight,
  Clock,
  DollarSign,
  MessageSquare,
  ShieldCheck,
  Tag,
} from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import {
  useMarkAllNotificationsAsRead,
  useMarkNotificationAsRead,
  useNotifications,
} from '@/features/notifications/useNotifications';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import type { Notification } from '@/types/notification';
import { formatRelativeTime } from '@/utils/time';

export default function CustomerNotificationsScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const notificationsQuery = useNotifications(userId);
  const markReadMutation = useMarkNotificationAsRead();
  const markAllReadMutation = useMarkAllNotificationsAsRead();
  const notifications = notificationsQuery.data ?? [];

  const handleNotificationPress = (item: Notification) => {
    if (!item.is_read) {
      markReadMutation.mutate(item.id);
    }
    const data = item.data as any;
    if (data?.request_id) {
      router.push(`/(customer)/requests/${data.request_id}`);
    } else if (data?.car_id) {
      router.push(`/(customer)/cars/${data.car_id}`);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'NEW_CAR_REQUEST_RESPONSE':
      case 'CAR_REQUEST_STATUS':
        return <Tag size={18} color="#10B981" />;
      case 'FAVORITE_PRICE_DROP':
        return <DollarSign size={18} color="#F59E0B" />;
      default:
        return <Bell size={18} color={primaryColor} />;
    }
=======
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

export default function NotificationsScreen() {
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('notifications.title'),
<<<<<<< HEAD
          headerRight: () =>
            notifications.length > 0 ? (
              <TouchableOpacity
                onPress={() => userId && markAllReadMutation.mutate(userId)}
                className="flex-row items-center gap-1"
              >
                <CheckCheck size={16} color={primaryColor} />
                <Text className="text-primary font-semibold text-xs">
                  {t('notifications.markAllAsRead')}
                </Text>
              </TouchableOpacity>
            ) : null,
        }}
      />

      <View className="flex-1 px-4 pt-3">
        {notificationsQuery.isLoading ? (
          <View className="flex-1 items-center justify-center p-8">
            <ActivityIndicator size="large" color={primaryColor} />
          </View>
        ) : notifications.length === 0 ? (
          <EmptyState
            title={t('notifications.emptyTitle', 'No Notifications')}
            description={
              userId
                ? t('notifications.emptyDescription', 'You will see car request updates, messages, and appointments here.')
                : 'Sign in to receive price drop alerts, dealer quotes, and appointment notifications.'
            }
            actionLabel={!userId ? 'Sign In' : undefined}
            onAction={!userId ? () => router.push('/(auth)/login') : undefined}
          />
        ) : (
          <FlatList
            data={notifications}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-2.5 pb-10"
            refreshControl={
              <RefreshControl
                refreshing={notificationsQuery.isRefetching}
                onRefresh={() => notificationsQuery.refetch()}
              />
            }
            renderItem={({ item }) => (
              <Pressable onPress={() => handleNotificationPress(item)}>
                <Card
                  className={`p-3.5 flex-row items-start gap-3 ${
                    !item.is_read ? 'border-primary/40 bg-primary/5' : ''
                  }`}
                >
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-muted mt-0.5">
                    {getNotificationIcon(item.type)}
                  </View>

                  <View className="flex-1 gap-1">
                    <View className="flex-row items-center justify-between">
                      <Text className="font-bold text-sm" numberOfLines={1}>
                        {item.title}
                      </Text>
                      {!item.is_read && (
                        <View className="h-2 w-2 rounded-full bg-primary" />
                      )}
                    </View>

                    {item.body && (
                      <Text variant="caption" className="text-xs text-foreground/80 leading-4">
                        {item.body}
                      </Text>
                    )}

                    <View className="flex-row items-center gap-1 pt-1">
                      <Clock size={11} color={mutedColor} />
                      <Text variant="caption" className="text-[10px]">
                        {formatRelativeTime(item.created_at, language)}
                      </Text>
                    </View>
                  </View>
                </Card>
              </Pressable>
            )}
          />
        )}
      </View>
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    </Screen>
  );
}
