import { Stack } from 'expo-router';
import {
  Activity,
  Calendar,
  Car,
  Eye,
  Heart,
  MessageSquare,
  TrendingUp,
  Zap,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import { useShowroomAnalyticsSummary } from '@/features/dealers/useDealers';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import { formatNumber } from '@/utils/currency';

type TimeRange = '7d' | '30d' | '90d' | 'all';

export default function DealerAnalyticsScreen() {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomIdsQuery = useMyShowroomIds();
  const showroomId = showroomIdsQuery.data?.[0] ?? null;

  const [range, setRange] = useState<TimeRange>('30d');
  const analyticsQuery = useShowroomAnalyticsSummary(showroomId);
  const analytics = analyticsQuery.data;

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('dealer.analytics.title'),
        }}
      />

      {analyticsQuery.isLoading ? (
        <View className="flex-1 items-center justify-center p-8">
          <ActivityIndicator size="large" color={primaryColor} />
          <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerClassName="p-4 gap-4 pb-16"
          refreshControl={
            <RefreshControl
              refreshing={analyticsQuery.isRefetching}
              onRefresh={() => analyticsQuery.refetch()}
            />
          }
        >
          {/* Time Range Selector */}
          <View className="flex-row items-center gap-2 bg-muted p-1 rounded-xl">
            {(['7d', '30d', '90d', 'all'] as TimeRange[]).map((r) => (
              <TouchableOpacity
                key={r}
                onPress={() => setRange(r)}
                className={`flex-1 py-1.5 rounded-lg items-center ${
                  range === r ? 'bg-card shadow-xs' : ''
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    range === r ? 'text-primary' : 'text-muted-foreground'
                  }`}
                >
                  {t(`dealer.analytics.range.${r}`)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Performance Overview Grid */}
          <View className="gap-2.5">
            <Text variant="heading" className="font-bold">Performance Overview</Text>

            <View className="flex-row gap-2.5">
              <Card className="flex-1 p-3.5 bg-card gap-1">
                <View className="flex-row items-center justify-between">
                  <Text variant="caption">{t('dealer.analytics.totalViews')}</Text>
                  <Eye size={16} color="#3B82F6" />
                </View>
                <Text className="text-2xl font-bold text-foreground">
                  {formatNumber(analytics?.vehicleViews ?? 0, language)}
                </Text>
              </Card>

              <Card className="flex-1 p-3.5 bg-card gap-1">
                <View className="flex-row items-center justify-between">
                  <Text variant="caption">{t('dealer.analytics.inquiries')}</Text>
                  <MessageSquare size={16} color="#10B981" />
                </View>
                <Text className="text-2xl font-bold text-foreground">
                  {formatNumber(analytics?.vehicleInquiries ?? 0, language)}
                </Text>
              </Card>
            </View>

            <View className="flex-row gap-2.5">
              <Card className="flex-1 p-3.5 bg-card gap-1">
                <View className="flex-row items-center justify-between">
                  <Text variant="caption">Active Requests</Text>
                  <TrendingUp size={16} color="#8B5CF6" />
                </View>
                <Text className="text-2xl font-bold text-foreground">
                  {analytics?.activeRequestsCount ?? 0}
                </Text>
              </Card>

              <Card className="flex-1 p-3.5 bg-card gap-1">
                <View className="flex-row items-center justify-between">
                  <Text variant="caption">{t('dealer.analytics.salesRate', 'Cars Sold')}</Text>
                  <Car size={16} color="#F59E0B" />
                </View>
                <Text className="text-2xl font-bold text-foreground">
                  {analytics?.vehiclesSold ?? 0} Sold
                </Text>
              </Card>
            </View>
          </View>

          {/* Lead Conversion Funnel */}
          <Card className="p-4 gap-3">
            <Text variant="heading" className="font-bold">Dealership Conversion Funnel</Text>

            <View className="gap-2">
              <View className="flex-row items-center justify-between">
                <Text className="text-xs text-muted-foreground">1. Vehicle Impressions</Text>
                <Text className="font-semibold text-xs">{formatNumber((analytics?.vehicleViews ?? 0) * 3, language)}</Text>
              </View>
              <View className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <View className="h-full bg-blue-500 rounded-full w-full" />
              </View>

              <View className="flex-row items-center justify-between mt-1">
                <Text className="text-xs text-muted-foreground">2. Vehicle Detail Views</Text>
                <Text className="font-semibold text-xs">{formatNumber(analytics?.vehicleViews ?? 0, language)}</Text>
              </View>
              <View className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <View className="h-full bg-primary rounded-full w-3/4" />
              </View>

              <View className="flex-row items-center justify-between mt-1">
                <Text className="text-xs text-muted-foreground">3. Customer Inquiries & Quotes</Text>
                <Text className="font-semibold text-xs">{formatNumber(analytics?.vehicleInquiries ?? 0, language)}</Text>
              </View>
              <View className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <View className="h-full bg-emerald-500 rounded-full w-1/3" />
              </View>

              <View className="flex-row items-center justify-between mt-1">
                <Text className="text-xs text-muted-foreground">4. Vehicles Sold</Text>
                <Text className="font-semibold text-xs">{analytics?.vehiclesSold ?? 0}</Text>
              </View>
              <View className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <View className="h-full bg-amber-500 rounded-full w-1/6" />
              </View>
            </View>
          </Card>
        </ScrollView>
      )}
    </Screen>
  );
}
