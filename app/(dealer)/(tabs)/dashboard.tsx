import { router } from 'expo-router';
import {
  CalendarClock,
  CheckCircle2,
  ChartColumn,
  ChevronRight,
  FileText,
  MessageCircle,
  Plus,
  XCircle,
} from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { AppointmentCard } from '@/components/appointments/appointment-card';
import { RequestCard } from '@/components/carRequests/request-card';
import { CarCard } from '@/components/cars/car-card';
import { NotificationBell } from '@/components/common/notification-bell';
import { Screen } from '@/components/common/screen';
import { DashboardPreviewSection } from '@/components/dealer/dashboard-preview-section';
import { ShowroomSwitcher } from '@/components/dealer/showroom-switcher';
import { UsageRow } from '@/components/dealer/usage-row';
import { Avatar } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';
import { useUpcomingShowroomAppointments } from '@/features/appointments/useAppointments';
import { useAuth } from '@/features/auth/useAuth';
import { useMatchedCarRequests } from '@/features/carRequests/useDealerCarRequests';
import {
  useDealerKpis,
  useDealerRecentActivity,
  useVehiclePerformance,
} from '@/features/dealer/useDealerHome';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import { useShowroomConversations } from '@/features/messages/useConversation';
import { useSubscriptionSummary } from '@/features/subscriptions/useSubscriptions';
import { useThemeColor } from '@/hooks/useThemeColor';
import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import { getAvatarUrl } from '@/lib/storage';
import { useLocaleStore } from '@/stores/localeStore';
import { formatRelativeTime } from '@/utils/time';

interface QuickAction {
  key: string;
  label: string;
  icon: typeof Plus;
  onPress: () => void;
}

/**
 * The Dealer App's own Home rebuild (Prompt 32 Phase C), mirroring the
 * customer Home's own composition discipline (Prompt 31 Phase C): every
 * section is its own independently loading/erroring query so one slow
 * section never blocks the rest of the dashboard.
 */
export default function DealerDashboardScreen() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const { activeShowroomId, showroomIds } = useActiveShowroomId();
  const [refreshing, setRefreshing] = useState(false);
  const primary = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');
  const successColor = useThemeColor('success');
  const destructive = useThemeColor('destructive');
  const language = useLocaleStore((state) => state.language);

  const kpisQuery = useDealerKpis(showroomIds);
  const performanceQuery = useVehiclePerformance(showroomIds);
  const activityQuery = useDealerRecentActivity(showroomIds);
  const newRequestsQuery = useMatchedCarRequests(showroomIds, 'new');
  const upcomingAppointmentsQuery = useUpcomingShowroomAppointments(showroomIds);
  const conversationsQuery = useShowroomConversations(showroomIds, 5);
  const subscriptionQuery = useSubscriptionSummary(activeShowroomId);

  const refresh = async () => {
    setRefreshing(true);
    // dealerHome.all() only covers KPIs/performance/activity -- the
    // requests/appointments/messages/subscription previews live under
    // their own root keys (shared with those features' full screens), so
    // a real "refresh everything on this page" needs each of them too.
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.dealerHome.all() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.all() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations.all() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all() }),
    ]);
    setRefreshing(false);
  };

  const quickActions: QuickAction[] = [
    {
      key: 'addVehicle',
      label: t('dealerHome.quickActions.addVehicle'),
      icon: Plus,
      onPress: () => router.push('/(dealer)/cars/create'),
    },
    {
      key: 'carRequests',
      label: t('dealerHome.quickActions.carRequests'),
      icon: FileText,
      onPress: () => router.push('/(dealer)/car-requests'),
    },
    {
      key: 'appointments',
      label: t('nav.appointments'),
      icon: CalendarClock,
      onPress: () => router.push('/(dealer)/(tabs)/appointments'),
    },
    {
      key: 'messages',
      label: t('nav.messages'),
      icon: MessageCircle,
      onPress: () => router.push('/(dealer)/(tabs)/messages'),
    },
    {
      key: 'analytics',
      label: t('nav.analytics'),
      icon: ChartColumn,
      onPress: () => router.push('/(dealer)/analytics'),
    },
  ];

  const kpis = kpisQuery.data;

  return (
    <Screen edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-6 px-4 pb-10"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={primary}
          />
        }
      >
        <View className="flex-row items-center justify-between py-3">
          <View className="flex-1 flex-row items-center gap-2">
            {showroomIds.length > 1 && activeShowroomId ? (
              <ShowroomSwitcher showroomIds={showroomIds} activeShowroomId={activeShowroomId} />
            ) : (
              <Text variant="heading" numberOfLines={1}>
                {profile?.full_name ?? t('nav.dashboard')}
              </Text>
            )}
          </View>
          <View className="flex-row items-center gap-4">
            <NotificationBell />
            <Pressable
              onPress={() => router.push('/(dealer)/(tabs)/profile')}
              accessibilityRole="button"
              accessibilityLabel={t('nav.profile')}
            >
              <Avatar uri={getAvatarUrl(profile?.avatar_url)} name={profile?.full_name} size={36} />
            </Pressable>
          </View>
        </View>

        {subscriptionQuery.data?.plan && (
          <Pressable
            onPress={() => router.push('/(dealer)/settings/subscription')}
            accessibilityRole="button"
          >
            <Card>
              <CardContent className="gap-3">
                <View className="flex-row items-center justify-between">
                  <Text variant="heading">{subscriptionQuery.data.plan.name.toUpperCase()}</Text>
                  <View className="flex-row items-center gap-1">
                    <Text variant="caption" className="text-muted-foreground">
                      {t('dealerHome.manageSubscription')}
                    </Text>
                    <ChevronRight size={16} color={mutedColor} />
                  </View>
                </View>
                <UsageRow
                  label={t('dealerHome.usage.vehicles')}
                  used={subscriptionQuery.data.usage.listings}
                  limit={subscriptionQuery.data.plan.max_active_listings}
                />
                <UsageRow
                  label={t('dealerHome.usage.branches')}
                  used={subscriptionQuery.data.usage.branches}
                  limit={subscriptionQuery.data.plan.max_branches}
                />
                <UsageRow
                  label={t('dealerHome.usage.staff')}
                  used={subscriptionQuery.data.usage.staff}
                  limit={subscriptionQuery.data.plan.max_staff}
                />
              </CardContent>
            </Card>
          </Pressable>
        )}

        <View className="flex-row flex-wrap gap-3">
          <KpiCard label={t('dealerHome.kpis.activeVehicles')} value={kpis?.activeVehicles} />
          <KpiCard label={t('dealerHome.kpis.pendingVehicles')} value={kpis?.pendingVehicles} />
          <KpiCard label={t('dealerHome.kpis.appointments')} value={kpis?.upcomingAppointments} />
          <KpiCard label={t('dealerHome.kpis.carRequests')} value={kpis?.newCarRequests} />
        </View>

        <View className="flex-row justify-between">
          {quickActions.map((action) => (
            <Pressable
              key={action.key}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              className="w-14 items-center gap-1.5"
            >
              <View className="h-12 w-12 items-center justify-center rounded-full bg-secondary">
                <action.icon size={20} color={mutedColor} />
              </View>
              <Text variant="caption" className="text-center" numberOfLines={1}>
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {performanceQuery.isPending && (
          <View className="gap-3">
            <Text variant="heading">{t('dealerHome.vehiclePerformance.title')}</Text>
            <View className="flex-row gap-3">
              <Skeleton className="h-40 w-32" />
              <Skeleton className="h-40 w-32" />
              <Skeleton className="h-40 w-32" />
            </View>
          </View>
        )}

        {performanceQuery.data && performanceQuery.data.recentlyAdded.length > 0 && (
          <View className="gap-3">
            <Text variant="heading">{t('dealerHome.vehiclePerformance.title')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row gap-3">
                {performanceQuery.data.recentlyAdded.map((car) => (
                  <View key={car.id} className="w-44">
                    <CarCard
                      car={car}
                      coverImageUrl={car.coverImageUrl}
                      onPress={() => router.push(`/(dealer)/cars/${car.id}`)}
                    />
                  </View>
                ))}
              </View>
            </ScrollView>
          </View>
        )}

        <DashboardPreviewSection
          title={t('dealerHome.newRequests.title')}
          query={newRequestsQuery}
          keyExtractor={(request) => request.id}
          emptyLabel={t('carRequest.dealerCenter.emptyDescription')}
          viewAllHref="/(dealer)/car-requests"
          renderItem={(request) => (
            <RequestCard
              request={request}
              onPress={() => router.push(`/(dealer)/car-requests/${request.id}`)}
            />
          )}
        />

        <DashboardPreviewSection
          title={t('dealerHome.upcomingAppointments.title')}
          query={upcomingAppointmentsQuery}
          keyExtractor={(appointment) => appointment.id}
          emptyLabel={t('emptyStates.appointments.description')}
          viewAllHref="/(dealer)/(tabs)/appointments"
          renderItem={(appointment) => (
            <AppointmentCard
              appointment={appointment}
              customerName={appointment.customer_name}
              vehicleTitle={appointment.car_title}
            />
          )}
        />

        <DashboardPreviewSection
          title={t('dealerHome.recentMessages.title')}
          query={conversationsQuery}
          keyExtractor={(conversation) => conversation.id}
          emptyLabel={t('emptyStates.messages.description')}
          viewAllHref="/(dealer)/(tabs)/messages"
          renderItem={(conversation) => (
            <Pressable
              onPress={() => router.push(`/(dealer)/conversations/${conversation.id}`)}
              accessibilityRole="button"
            >
              <Card className="flex-row items-center justify-between">
                <View className="flex-1 gap-0.5">
                  <Text variant="label" numberOfLines={1}>
                    {conversation.car_title ?? t('conversation.unknownShowroom')}
                  </Text>
                  {conversation.last_message_at && (
                    <Text variant="caption" className="text-muted-foreground">
                      {formatRelativeTime(conversation.last_message_at, language)}
                    </Text>
                  )}
                </View>
                {conversation.showroom_unread_count > 0 && (
                  <View className="h-2 w-2 rounded-full bg-primary" />
                )}
              </Card>
            </Pressable>
          )}
        />

        <DashboardPreviewSection
          title={t('dealerHome.recentActivity.title')}
          query={activityQuery}
          keyExtractor={(item) => `${item.type}-${item.entityId}`}
          emptyLabel={t('dealerHome.recentActivity.empty')}
          renderItem={(item) => (
            <View className="flex-row items-center gap-3 rounded-md border border-border p-3">
              {item.type === 'VEHICLE_REJECTED' || item.type === 'APPOINTMENT_CANCELLED' ? (
                <XCircle size={18} color={destructive} />
              ) : (
                <CheckCircle2 size={18} color={successColor} />
              )}
              <View className="flex-1 gap-0.5">
                <Text variant="caption" numberOfLines={1}>
                  {t(`dealerHome.recentActivity.types.${item.type}`, { title: item.title })}
                </Text>
                <Text variant="caption" className="text-muted-foreground">
                  {formatRelativeTime(item.occurredAt, language)}
                </Text>
              </View>
            </View>
          )}
        />
      </ScrollView>
    </Screen>
  );
}

function KpiCard({ label, value }: { label: string; value: number | undefined }) {
  return (
    <Card className="min-w-[47%] flex-1">
      <CardContent className="gap-1">
        <Text variant="title">{value ?? '–'}</Text>
        <Text variant="caption" className="text-muted-foreground">
          {label}
        </Text>
      </CardContent>
    </Card>
  );
}
