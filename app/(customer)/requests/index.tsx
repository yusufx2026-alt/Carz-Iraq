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
import { useAuth } from '@/features/auth/useAuth';
import { useMyCarRequests } from '@/features/carRequests/useCarRequests';
import type { CarRequestListTab } from '@/services/carRequests.service';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency } from '@/utils/currency';

const TABS: CarRequestListTab[] = ['active', 'closed', 'expired', 'cancelled'];

export default function MyCarRequestsScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const [tab, setTab] = useState<CarRequestListTab>('active');
  const requestsQuery = useMyCarRequests(userId, tab);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('carRequest.myRequests.title') }} />

      <Tabs
        value={tab}
        defaultValue="active"
        onValueChange={(value) => setTab(value as CarRequestListTab)}
        className="mb-3"
      >
        <TabsList>
          {TABS.map((value) => (
            <TabsTrigger key={value} value={value} label={t(`carRequest.tabs.${value}`)} />
          ))}
        </TabsList>
      </Tabs>

      <QueryBoundary
        query={requestsQuery}
        isEmpty={(requests) => requests.length === 0}
        emptyTitle={t('carRequest.myRequests.emptyTitle')}
        emptyDescription={t('carRequest.myRequests.emptyDescription')}
      >
        {(requests) => (
          <FlatList
            data={requests}
            keyExtractor={(item) => item.id}
            contentContainerClassName="gap-3 pb-6"
            renderItem={({ item }) => (
              <Pressable
                onPress={() => router.push(`/(customer)/requests/${item.id}`)}
                accessibilityRole="button"
              >
                <Card>
                  <CardContent>
                    <Text variant="heading">
                      {item.brand_name} {item.model_name}
                    </Text>
                    <View className="flex-row flex-wrap items-center gap-2 pt-2">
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
                      <Badge label={t(`carRequest.status.${item.status}`)} />
                    </View>
                    <Text variant="caption" className="pt-2">
                      {t('carRequest.myRequests.responseCount', { count: item.response_count })}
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
