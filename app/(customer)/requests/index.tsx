import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl } from 'react-native';

import { RequestCard } from '@/components/carRequests/request-card';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useAuth } from '@/features/auth/useAuth';
import { useMyCarRequests } from '@/features/carRequests/useCarRequests';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { CarRequestListTab } from '@/services/carRequests.service';

const TABS: CarRequestListTab[] = ['active', 'closed', 'expired', 'cancelled'];

export default function MyCarRequestsScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const [tab, setTab] = useState<CarRequestListTab>('active');
  const requestsQuery = useMyCarRequests(userId, tab);
  const primary = useThemeColor('primary');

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
            refreshControl={
              <RefreshControl
                refreshing={requestsQuery.isRefetching}
                onRefresh={() => void requestsQuery.refetch()}
                tintColor={primary}
              />
            }
            renderItem={({ item }) => (
              <RequestCard
                request={item}
                onPress={() => router.push(`/(customer)/requests/${item.id}`)}
                showResponseCount
              />
            )}
          />
        )}
      </QueryBoundary>
    </Screen>
  );
}
