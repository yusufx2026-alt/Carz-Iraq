import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, View } from 'react-native';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import { usePayments } from '@/features/subscriptions/useSubscriptions';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency } from '@/utils/currency';
import { formatDate } from '@/utils/time';

export default function DealerBillingScreen() {
  const { t } = useTranslation();
  const { activeShowroomId } = useActiveShowroomId();
  const paymentsQuery = usePayments(activeShowroomId);
  const language = useLocaleStore((state) => state.language);
  const primary = useThemeColor('primary');

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerBilling.billingHistory') }} />

      {paymentsQuery.isPending ? (
        <LoadingState />
      ) : paymentsQuery.isError ? (
        <ErrorState error={paymentsQuery.error} onRetry={() => void paymentsQuery.refetch()} />
      ) : paymentsQuery.data.length === 0 ? (
        <EmptyState
          title={t('dealerBilling.billingEmptyTitle')}
          description={t('dealerBilling.billingEmptyDescription')}
        />
      ) : (
        <FlatList
          data={paymentsQuery.data}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-10"
          refreshControl={
            <RefreshControl
              refreshing={paymentsQuery.isRefetching}
              onRefresh={() => void paymentsQuery.refetch()}
              tintColor={primary}
            />
          }
          renderItem={({ item }) => (
            <Card>
              <CardContent className="flex-row items-center justify-between">
                <View className="gap-1">
                  <Text variant="label">
                    {formatCurrency(item.amount, item.currency, language)}
                  </Text>
                  <Text variant="caption" className="text-muted-foreground">
                    {t(`billing.paymentMethod.${item.method}`)}
                    {' · '}
                    {formatDate(item.paid_at ?? item.created_at, language)}
                  </Text>
                </View>
                <StatusBadge domain="payment" status={item.status} />
              </CardContent>
            </Card>
          )}
        />
      )}
    </Screen>
  );
}
