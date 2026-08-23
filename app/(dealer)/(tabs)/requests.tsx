import { router } from 'expo-router';
import {
  Calendar,
  CheckCircle,
  Clock,
  MapPin,
  MessageSquare,
  Search,
  Sparkles,
  Tag,
} from 'lucide-react-native';
import React, { useState } from 'react';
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
import { Card, CardContent } from '@/components/ui/card';
import { DisclosureChevron } from '@/components/ui/disclosure-chevron';
import { EmptyState } from '@/components/ui/empty-state';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { useMatchedCarRequests } from '@/features/carRequests/useDealerCarRequests';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { DealerCarRequestTab } from '@/services/carRequests.service';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency, formatNumber } from '@/utils/currency';
import { formatRelativeTime } from '@/utils/time';

const TABS: DealerCarRequestTab[] = ['new', 'responded', 'closed', 'expired'];

export default function DealerRequestsTabScreen() {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const showroomIdsQuery = useMyShowroomIds();
  const showroomIds = showroomIdsQuery.data ?? [];

  const [tab, setTab] = useState<DealerCarRequestTab>('new');
  const requestsQuery = useMatchedCarRequests(showroomIds, tab);
  const requests = requestsQuery.data ?? [];

  return (
    <Screen edges={['top']}>
      {/* Header */}
      <View className="px-4 pt-2 pb-2">
        <Text variant="title" className="font-bold">{t('carRequest.dealerCenter.title')}</Text>
        <Text variant="caption">Customer car requests matched to your dealership</Text>
      </View>

      {/* Tabs */}
      <View className="px-4 my-2">
        <Tabs
          value={tab}
          defaultValue="new"
          onValueChange={(v) => setTab(v as DealerCarRequestTab)}
        >
          <TabsList>
            {TABS.map((value) => (
              <TabsTrigger
                key={value}
                value={value}
                label={t(`carRequest.dealerTabs.${value === 'new' ? 'new' : value === 'responded' ? 'responded' : value === 'closed' ? 'closed' : 'expired'}`)}
              />
            ))}
          </TabsList>
        </Tabs>
      </View>

      {/* Content List */}
      <View className="flex-1 px-4 pt-1">
        {requestsQuery.isLoading ? (
          <View className="flex-1 items-center justify-center p-8">
            <ActivityIndicator size="large" color={primaryColor} />
            <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
          </View>
        ) : requestsQuery.isError ? (
          <View className="flex-1 items-center justify-center p-8">
            <Text className="text-destructive font-bold text-base">{t('errors.title')}</Text>
          </View>
        ) : requests.length === 0 ? (
          <EmptyState
            title={t('carRequest.dealerCenter.emptyTitle')}
            description={t('carRequest.dealerCenter.emptyDescription')}
          />
        ) : (
          <FlatList
            data={requests}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 pb-16"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={requestsQuery.isRefetching}
                onRefresh={() => requestsQuery.refetch()}
              />
            }
            renderItem={({ item }) => (
              <Pressable
                onPress={() => router.push(`/(dealer)/car-requests/${item.id}`)}
                accessibilityRole="button"
              >
                <Card className="p-4 gap-2.5">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-1 pr-2">
                      <Text variant="heading" className="font-bold">
                        {item.brand_name} {item.model_name}
                      </Text>
                      <Text variant="caption" className="mt-0.5">
                        {t('carRequest.dealerCenter.requestedAgo', {
                          time: formatRelativeTime(item.created_at, language),
                        })}
                      </Text>
                    </View>
                    <Badge variant="default" label={tab === 'new' ? 'Quote Available' : 'View'} />
                  </View>

                  <View className="flex-row flex-wrap items-center gap-2 pt-1">
                    {(item.min_year || item.max_year) && (
                      <Badge
                        variant="secondary"
                        label={`${item.min_year ?? ''}–${item.max_year ?? ''}`}
                      />
                    )}
                    {(item.min_price || item.max_price) && (
                      <Badge
                        variant="secondary"
                        label={`${item.min_price ? formatCurrency(item.min_price, item.currency, language) : ''}–${item.max_price ? formatCurrency(item.max_price, item.currency, language) : ''}`}
                      />
                    )}
                    {item.governorate && (
                      <View className="flex-row items-center gap-1 bg-muted px-2 py-0.5 rounded-md">
                        <MapPin size={11} color={mutedColor} />
                        <Text variant="caption">{item.governorate}</Text>
                      </View>
                    )}
                  </View>

                  {/* Customer Additional requirements snippet */}
                  <View className="flex-row items-center justify-between pt-2 border-t border-border mt-1">
                    <View className="flex-row items-center gap-1.5 flex-1 pr-2">
                      <Sparkles size={14} color={primaryColor} />
                      <Text variant="caption" numberOfLines={1}>
                        Match available in inventory
                      </Text>
                    </View>
                    <DisclosureChevron size={16} color={mutedColor} />
                  </View>
                </Card>
              </Pressable>
            )}
          />
        )}
      </View>
    </Screen>
  );
}
