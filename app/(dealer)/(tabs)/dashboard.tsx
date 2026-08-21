import { router } from 'expo-router';
import {
<<<<<<< HEAD
  Bell,
  Building2,
  Car,
  ChevronRight,
  Eye,
  FileText,
  Heart,
  Plus,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Zap,
} from 'lucide-react-native';
import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import { useMatchedCarRequests } from '@/features/carRequests/useDealerCarRequests';
import { useDealerContext, useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import {
  useShowroomAnalyticsSummary,
  useShowroomDetails,
  useShowroomPlanUsage,
} from '@/features/dealers/useDealers';
import { useUnreadNotificationsCount } from '@/features/notifications/useNotifications';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import { formatNumber } from '@/utils/currency';
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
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
<<<<<<< HEAD
  const { profile, userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomIdsQuery = useMyShowroomIds();
  const showroomIds = showroomIdsQuery.data ?? [];
  const primaryShowroomId = showroomIds[0] ?? null;

  // Showroom details, analytics, plan usage
  const showroomQuery = useShowroomDetails(primaryShowroomId);
  const analyticsQuery = useShowroomAnalyticsSummary(primaryShowroomId);
  const planUsageQuery = useShowroomPlanUsage(primaryShowroomId);
  const unreadNotificationsQuery = useUnreadNotificationsCount(userId);

  // Feeds
  const requestsQuery = useMatchedCarRequests(showroomIds, 'new');

  const showroom = showroomQuery.data;
  const analytics = analyticsQuery.data;
  const planUsage = planUsageQuery.data;
  const recentRequests = (requestsQuery.data ?? []).slice(0, 3);

  const isRefreshing =
    showroomQuery.isRefetching ||
    analyticsQuery.isRefetching ||
    planUsageQuery.isRefetching;

  const handleRefresh = () => {
    void showroomQuery.refetch();
    void analyticsQuery.refetch();
    void planUsageQuery.refetch();
    void requestsQuery.refetch();
  };

=======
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

>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
  return (
    <Screen edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
<<<<<<< HEAD
        contentContainerClassName="pb-16"
        refreshControl={
          <RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} />
        }
      >
        {/* Welcome Header */}
        <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
          <View className="flex-1 pr-2">
            <View className="flex-row items-center gap-1.5">
              <Text variant="title" className="font-bold">
                {showroom?.name || profile?.full_name || t('dealer.dashboard.title', 'Dealer Hub')}
              </Text>
              <ShieldCheck size={16} color="#16A34A" />
            </View>
            <Text variant="caption" className="text-muted-foreground">
              {showroom?.city ? `${showroom.city} • Verified Dealership` : 'Dealership Hub'}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => router.push('/(dealer)/notifications')}
            className="relative h-10 w-10 items-center justify-center rounded-full bg-muted"
            activeOpacity={0.7}
          >
            <Bell size={20} color={mutedColor} />
            {(unreadNotificationsQuery.data ?? 0) > 0 && (
              <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-destructive" />
            )}
          </TouchableOpacity>
        </View>

        {/* Capacity / Subscription Usage Meter */}
        {planUsage && (
          <View className="px-4 mt-4">
            <Card className="p-4 bg-primary/5 border border-primary/20">
              <View className="flex-row items-center justify-between mb-2">
                <View className="flex-row items-center gap-2">
                  <Zap size={16} color={primaryColor} />
                  <Text className="font-bold text-sm text-foreground">
                    {planUsage.planName} Plan Capacity
                  </Text>
                </View>
                <Badge
                  variant={planUsage.isAtCapacity ? 'destructive' : 'default'}
                  label={`${planUsage.activeCarsCount} / ${planUsage.maxCarsAllowed} Cars`}
                />
              </View>

              {/* Visual Progress Bar */}
              <View className="h-2 w-full bg-muted rounded-full overflow-hidden mb-2">
                <View
                  className={`h-full rounded-full ${
                    planUsage.isAtCapacity ? 'bg-destructive' : 'bg-primary'
                  }`}
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round(
                        (planUsage.activeCarsCount / Math.max(1, planUsage.maxCarsAllowed)) * 100,
                      ),
                    )}%`,
                  }}
                />
              </View>

              <View className="flex-row items-center justify-between">
                <Text variant="caption" className="text-muted-foreground">
                  {planUsage.remainingCars} slots available
                </Text>
                <Pressable onPress={() => router.push('/(dealer)/subscription')}>
                  <Text variant="caption" className="text-primary font-bold">
                    Manage Plan →
                  </Text>
                </Pressable>
              </View>
            </Card>
          </View>
        )}

        {/* Live Performance KPIs */}
        <View className="px-4 mt-5">
          <Text variant="caption" className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-2">
            Overview
          </Text>

          <View className="flex-row flex-wrap gap-2.5">
            {/* Active Inventory */}
            <Card className="flex-1 min-w-[140px] p-3.5 border border-border">
              <View className="flex-row items-center justify-between">
                <Text variant="caption" className="font-semibold text-muted-foreground">Inventory</Text>
                <Car size={16} color={primaryColor} />
              </View>
              <Text className="text-2xl font-bold text-foreground mt-1">
                {analytics?.activeListingsCount ?? planUsage?.activeCarsCount ?? 0}
              </Text>
              <Text variant="caption" className="text-muted-foreground mt-1">
                {analytics?.totalListingsCount ?? 0} total listings
              </Text>
            </Card>

            {/* Total Views */}
            <Card className="flex-1 min-w-[140px] p-3.5 border border-border">
              <View className="flex-row items-center justify-between">
                <Text variant="caption" className="font-semibold text-muted-foreground">Views</Text>
                <Eye size={16} color="#3B82F6" />
              </View>
              <Text className="text-2xl font-bold text-foreground mt-1">
                {formatNumber(analytics?.totalViews ?? 0, language)}
              </Text>
              <Text variant="caption" className="text-muted-foreground mt-1">
                {formatNumber(analytics?.totalFavorites ?? 0, language)} saves
              </Text>
            </Card>

            {/* Matched Car Requests */}
            <Card className="flex-1 min-w-[140px] p-3.5 border border-border">
              <View className="flex-row items-center justify-between">
                <Text variant="caption" className="font-semibold text-muted-foreground">Requests</Text>
                <FileText size={16} color="#10B981" />
              </View>
              <Text className="text-2xl font-bold text-foreground mt-1">
                {recentRequests.length}
              </Text>
              <Text variant="caption" className="text-muted-foreground mt-1">
                Matching buyers
              </Text>
            </Card>

            {/* Total Sold */}
            <Card className="flex-1 min-w-[140px] p-3.5 border border-border">
              <View className="flex-row items-center justify-between">
                <Text variant="caption" className="font-semibold text-muted-foreground">Sold</Text>
                <TrendingUp size={16} color="#8B5CF6" />
              </View>
              <Text className="text-2xl font-bold text-foreground mt-1">
                {analytics?.soldListingsCount ?? 0}
              </Text>
              <Text variant="caption" className="text-muted-foreground mt-1">
                Completed sales
              </Text>
            </Card>
          </View>
        </View>

        {/* Quick Actions Bar */}
        <View className="px-4 mt-5">
          <Text variant="caption" className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-2">
            {t('dealer.dashboard.quickActions', 'Quick Actions')}
          </Text>

          <View className="flex-row items-center gap-2">
            <Button
              className="flex-1 flex-row items-center justify-center gap-1.5"
              onPress={() => router.push('/(dealer)/cars/create')}
            >
              <Plus size={16} color="#FFFFFF" />
              <Text className="text-white font-bold text-xs">
                {t('dealer.dashboard.addVehicle', 'Add Vehicle')}
              </Text>
            </Button>

            <Button
              variant="outline"
              className="flex-1 flex-row items-center justify-center gap-1.5"
              onPress={() => router.push('/(dealer)/(tabs)/requests')}
            >
              <FileText size={16} color={primaryColor} />
              <Text className="text-primary font-bold text-xs">
                {t('dealer.dashboard.viewRequests', 'View Requests')}
              </Text>
            </Button>
          </View>
        </View>

        {/* Recent Customer Requests Feed */}
        <View className="mt-6 px-4">
          <View className="flex-row items-center justify-between mb-3">
            <Text variant="title" className="font-bold">{t('dealer.dashboard.recentRequests', 'Matching Buyer Requests')}</Text>
            <Pressable onPress={() => router.push('/(dealer)/(tabs)/requests')}>
              <Text variant="caption" className="text-primary font-semibold">{t('common.seeAll', 'See All')}</Text>
            </Pressable>
          </View>

          {recentRequests.length === 0 ? (
            <Card className="p-4 items-center justify-center">
              <Text variant="caption">{t('dealer.dashboard.noRecentRequests', 'No matching customer requests at the moment.')}</Text>
            </Card>
          ) : (
            <View className="gap-2.5">
              {recentRequests.map((req) => (
                <Pressable
                  key={req.id}
                  onPress={() => router.push(`/(dealer)/car-requests/${req.id}`)}
                >
                  <Card className="p-3 flex-row items-center justify-between">
                    <View className="gap-0.5 flex-1 pr-2">
                      <Text className="font-bold text-sm">
                        {req.brand_name} {req.model_name}
                      </Text>
                      <Text variant="caption">
                        {req.governorate ?? 'Iraq'} • {formatRelativeTime(req.created_at, language)}
                      </Text>
                    </View>
                    <Badge variant="default" label="Respond" />
                  </Card>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        {/* Showroom Hub Links */}
        <View className="mt-6 px-4">
          <Text variant="caption" className="font-bold text-xs uppercase tracking-wider text-muted-foreground mb-3">
            Dealership Tools
          </Text>

          <View className="gap-2.5">
            <Pressable
              onPress={() => router.push('/(dealer)/showroom')}
              className="p-3.5 rounded-2xl bg-card border border-border flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <Store size={20} color={primaryColor} />
                </View>
                <View>
                  <Text className="font-bold text-sm text-foreground">Showroom Profile</Text>
                  <Text variant="caption" className="text-muted-foreground">Branding, logo, phone, WhatsApp</Text>
                </View>
              </View>
              <ChevronRight size={18} color={mutedColor} />
            </Pressable>

            <Pressable
              onPress={() => router.push('/(dealer)/analytics')}
              className="p-3.5 rounded-2xl bg-card border border-border flex-row items-center justify-between"
            >
              <View className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
                  <TrendingUp size={20} color={primaryColor} />
                </View>
                <View>
                  <Text className="font-bold text-sm text-foreground">Performance Analytics</Text>
                  <Text variant="caption" className="text-muted-foreground">Listing impressions & conversion funnels</Text>
                </View>
              </View>
              <ChevronRight size={18} color={mutedColor} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
}
