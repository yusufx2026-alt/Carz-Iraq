import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { RefreshControl, ScrollView, View } from 'react-native';

import { Screen } from '@/components/common/screen';
import { UsageRow } from '@/components/dealer/usage-row';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import type {
  AppointmentStatus,
  CarRequestResponseStatus,
  ListingStatus,
} from '@/constants/statuses';
import {
  useAppointmentAnalytics,
  useCarRequestAnalytics,
  useVehicleAnalytics,
} from '@/features/dealer/useDealerAnalytics';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import { useSubscriptionSummary } from '@/features/subscriptions/useSubscriptions';
import { useThemeColor } from '@/hooks/useThemeColor';
import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';

type AnalyticsTab = 'overview' | 'vehicles' | 'appointments' | 'carRequests' | 'subscription';

export default function DealerAnalyticsScreen() {
  const { t } = useTranslation();
  const { activeShowroomId, showroomIds } = useActiveShowroomId();
  const [tab, setTab] = useState<AnalyticsTab>('overview');
  const [refreshing, setRefreshing] = useState(false);
  const primary = useThemeColor('primary');

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.dealerAnalytics.all() }),
      queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all() }),
    ]);
    setRefreshing(false);
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('nav.analytics') }} />
      <ScrollView
        contentContainerClassName="gap-4 pb-10"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={primary}
          />
        }
      >
        <Tabs value={tab} defaultValue="overview" onValueChange={(v) => setTab(v as AnalyticsTab)}>
          <TabsList>
            <TabsTrigger value="overview" label={t('dealerAnalytics.tabs.overview')} />
            <TabsTrigger value="vehicles" label={t('dealerAnalytics.tabs.vehicles')} />
            <TabsTrigger value="appointments" label={t('dealerAnalytics.tabs.appointments')} />
            <TabsTrigger value="carRequests" label={t('dealerAnalytics.tabs.carRequests')} />
            <TabsTrigger value="subscription" label={t('dealerAnalytics.tabs.subscription')} />
          </TabsList>

          <TabsContent value="overview">
            <OverviewTab showroomIds={showroomIds} />
          </TabsContent>
          <TabsContent value="vehicles">
            <VehiclesTab showroomIds={showroomIds} />
          </TabsContent>
          <TabsContent value="appointments">
            <AppointmentsTab showroomIds={showroomIds} />
          </TabsContent>
          <TabsContent value="carRequests">
            <CarRequestsTab showroomIds={showroomIds} />
          </TabsContent>
          <TabsContent value="subscription">
            <SubscriptionTab showroomId={activeShowroomId} />
          </TabsContent>
        </Tabs>
      </ScrollView>
    </Screen>
  );
}

function StatCard({ label, value }: { label: string; value: number | string }) {
  return (
    <Card className="min-w-[47%] flex-1">
      <CardContent className="gap-1">
        <Text variant="title">{value}</Text>
        <Text variant="caption" className="text-muted-foreground">
          {label}
        </Text>
      </CardContent>
    </Card>
  );
}

function StatBar({ label, value, max }: { label: string; value: number; max: number }) {
  const primary = useThemeColor('primary');
  const muted = useThemeColor('muted');
  const ratio = max > 0 ? value / max : 0;

  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between">
        <Text variant="caption">{label}</Text>
        <Text variant="caption" className="text-muted-foreground">
          {value}
        </Text>
      </View>
      <View className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: muted }}>
        <View
          className="h-full rounded-full"
          style={{ width: `${ratio * 100}%`, backgroundColor: primary }}
        />
      </View>
    </View>
  );
}

function OverviewTab({ showroomIds }: { showroomIds: string[] }) {
  const { t } = useTranslation();
  const vehiclesQuery = useVehicleAnalytics(showroomIds);
  const appointmentsQuery = useAppointmentAnalytics(showroomIds);
  const carRequestsQuery = useCarRequestAnalytics(showroomIds);

  if (vehiclesQuery.isPending || appointmentsQuery.isPending || carRequestsQuery.isPending) {
    return <Skeleton className="h-40 w-full" />;
  }

  const totalVehicles = vehiclesQuery.data
    ? Object.values(vehiclesQuery.data.byStatus).reduce((sum, count) => sum + count, 0)
    : 0;

  return (
    <View className="flex-row flex-wrap gap-3">
      <StatCard label={t('dealerAnalytics.overview.totalVehicles')} value={totalVehicles} />
      <StatCard
        label={t('dealerAnalytics.overview.totalAppointments')}
        value={appointmentsQuery.data?.total ?? 0}
      />
      <StatCard
        label={t('dealerAnalytics.overview.carRequestsMatched')}
        value={carRequestsQuery.data?.totalMatched ?? 0}
      />
      <StatCard
        label={t('dealerAnalytics.vehicles.totalViews')}
        value={vehiclesQuery.data?.totalViews ?? 0}
      />
    </View>
  );
}

function VehiclesTab({ showroomIds }: { showroomIds: string[] }) {
  const { t } = useTranslation();
  const vehiclesQuery = useVehicleAnalytics(showroomIds);

  if (vehiclesQuery.isPending) return <Skeleton className="h-64 w-full" />;
  const data = vehiclesQuery.data;
  if (!data) return null;

  const statuses = Object.keys(data.byStatus) as ListingStatus[];
  const maxCount = Math.max(...statuses.map((status) => data.byStatus[status]), 1);

  return (
    <View className="gap-4">
      <View className="flex-row flex-wrap gap-3">
        <StatCard label={t('dealerAnalytics.vehicles.totalViews')} value={data.totalViews} />
        <StatCard
          label={t('dealerAnalytics.vehicles.totalFavorites')}
          value={data.totalFavorites}
        />
        <StatCard
          label={t('dealerAnalytics.vehicles.totalInquiries')}
          value={data.totalInquiries}
        />
      </View>

      <Card>
        <CardContent className="gap-3">
          <Text variant="label">{t('dealerAnalytics.vehicles.statusBreakdown')}</Text>
          {statuses.map((status) => (
            <StatBar
              key={status}
              label={t(`car.status.${status}`)}
              value={data.byStatus[status]}
              max={maxCount}
            />
          ))}
        </CardContent>
      </Card>
    </View>
  );
}

function AppointmentsTab({ showroomIds }: { showroomIds: string[] }) {
  const { t } = useTranslation();
  const appointmentsQuery = useAppointmentAnalytics(showroomIds);

  if (appointmentsQuery.isPending) return <Skeleton className="h-64 w-full" />;
  const data = appointmentsQuery.data;
  if (!data) return null;

  const statuses = Object.keys(data.byStatus) as AppointmentStatus[];
  const maxCount = Math.max(...statuses.map((status) => data.byStatus[status]), 1);
  const completionDenominator =
    data.byStatus.COMPLETED +
    data.byStatus.CANCELLED +
    data.byStatus.DECLINED +
    data.byStatus.NO_SHOW;
  const completionRate =
    completionDenominator > 0
      ? Math.round((data.byStatus.COMPLETED / completionDenominator) * 100)
      : null;

  return (
    <View className="gap-4">
      <View className="flex-row flex-wrap gap-3">
        <StatCard label={t('dealerAnalytics.appointments.total')} value={data.total} />
        <StatCard
          label={t('dealerAnalytics.appointments.completionRate')}
          value={completionRate == null ? '—' : `${completionRate}%`}
        />
      </View>

      <Card>
        <CardContent className="gap-3">
          <Text variant="label">{t('dealerAnalytics.appointments.statusBreakdown')}</Text>
          {statuses.map((status) => (
            <StatBar
              key={status}
              label={t(`appointment.status.${status}`)}
              value={data.byStatus[status]}
              max={maxCount}
            />
          ))}
        </CardContent>
      </Card>
    </View>
  );
}

function CarRequestsTab({ showroomIds }: { showroomIds: string[] }) {
  const { t } = useTranslation();
  const carRequestsQuery = useCarRequestAnalytics(showroomIds);

  if (carRequestsQuery.isPending) return <Skeleton className="h-64 w-full" />;
  const data = carRequestsQuery.data;
  if (!data) return null;

  const statuses = Object.keys(data.byResponseStatus) as CarRequestResponseStatus[];
  const maxCount = Math.max(...statuses.map((status) => data.byResponseStatus[status]), 1);

  return (
    <View className="gap-4">
      <StatCard label={t('dealerAnalytics.carRequests.totalMatched')} value={data.totalMatched} />

      <Card>
        <CardContent className="gap-3">
          <Text variant="label">{t('dealerAnalytics.carRequests.responseBreakdown')}</Text>
          {statuses.map((status) => (
            <StatBar
              key={status}
              label={t(`carRequest.responseStatus.${status}`)}
              value={data.byResponseStatus[status]}
              max={maxCount}
            />
          ))}
        </CardContent>
      </Card>
    </View>
  );
}

function SubscriptionTab({ showroomId }: { showroomId: string | null }) {
  const { t } = useTranslation();
  const summaryQuery = useSubscriptionSummary(showroomId);

  if (summaryQuery.isPending) return <Skeleton className="h-40 w-full" />;
  const summary = summaryQuery.data;
  if (!summary?.plan) return null;

  return (
    <Card>
      <CardContent className="gap-3">
        <Text variant="heading">{summary.plan.name.toUpperCase()}</Text>
        <UsageRow
          label={t('dealerHome.usage.vehicles')}
          used={summary.usage.listings}
          limit={summary.plan.max_active_listings}
        />
        <UsageRow
          label={t('dealerHome.usage.branches')}
          used={summary.usage.branches}
          limit={summary.plan.max_branches}
        />
        <UsageRow
          label={t('dealerHome.usage.staff')}
          used={summary.usage.staff}
          limit={summary.plan.max_staff}
        />
        <Button
          variant="outline"
          label={t('dealerBilling.subscriptionTitle')}
          onPress={() => router.push('/(dealer)/settings/subscription')}
          className="mt-2"
        />
      </CardContent>
    </Card>
  );
}
