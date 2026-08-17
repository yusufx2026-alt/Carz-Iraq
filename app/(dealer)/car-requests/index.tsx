import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Text } from '@/components/ui/text';
import { useMatchedCarRequests } from '@/features/carRequests/useDealerCarRequests';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import type { DealerCarRequestTab } from '@/services/carRequests.service';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency } from '@/utils/currency';
import { formatRelativeTime } from '@/utils/time';

const TABS: DealerCarRequestTab[] = ['new', 'responded', 'closed', 'expired'];

export default function DealerCarRequestsScreen() {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const [tab, setTab] = useState<DealerCarRequestTab>('new');
  const showroomIdsQuery = useMyShowroomIds();
  const requestsQuery = useMatchedCarRequests(showroomIdsQuery.data ?? [], tab);

  return (
    <Screen edges={['top', 'bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('carRequest.dealerCenter.title') }} />

      <Tabs
        value={tab}
        defaultValue="new"
        onValueChange={(value) => setTab(value as DealerCarRequestTab)}
        className="mb-3"
      >
        <TabsList>
          {TABS.map((value) => (
            <TabsTrigger key={value} value={value} label={t(`carRequest.dealerTabs.${value}`)} />
          ))}
        </TabsList>
      </Tabs>

      <QueryBoundary
        query={requestsQuery}
        isEmpty={(requests) => requests.length === 0}
        emptyTitle={t('carRequest.dealerCenter.emptyTitle')}
        emptyDescription={t('carRequest.dealerCenter.emptyDescription')}
      >
        {(requests) => (
          <FlatList
            data={requests}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 pb-6"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => router.push(`/(dealer)/car-requests/${item.id}`)}
                accessibilityRole="button"
              >
                <Card>
                  <CardContent>
                    <Text variant="heading">
                      {item.brand_name} {item.model_name}
                    </Text>
                    <View className="flex-row flex-wrap gap-2 pt-2">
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
                        <Badge
                          variant="secondary"
                          label={t(`governorates.${item.governorate}`, item.governorate)}
                        />
                      )}
                    </View>
                    <Text variant="caption" className="pt-2">
                      {t('carRequest.dealerCenter.requestedAgo', {
                        time: formatRelativeTime(item.created_at, language),
                      })}
                    </Text>
                  </CardContent>
                </Card>
              </Pressable>
            )}
          />
        )}
      </QueryBoundary>
    </Screen>
  );
}
