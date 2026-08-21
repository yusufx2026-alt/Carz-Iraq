import { router } from 'expo-router';
import {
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
import { formatRelativeTime } from '@/utils/time';

export default function DealerDashboardScreen() {
  const { t } = useTranslation();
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

  return (
    <Screen edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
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
}
