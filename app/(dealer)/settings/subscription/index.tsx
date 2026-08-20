import { router, Stack } from 'expo-router';
import { ChevronRight, Receipt } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { UsageRow } from '@/components/dealer/usage-row';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import { useSubscriptionSummary } from '@/features/subscriptions/useSubscriptions';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency } from '@/utils/currency';
import { formatDate } from '@/utils/time';

export default function DealerSubscriptionScreen() {
  const { t } = useTranslation();
  const { activeShowroomId } = useActiveShowroomId();
  const summaryQuery = useSubscriptionSummary(activeShowroomId);
  const mutedColor = useThemeColor('mutedForeground');
  const language = useLocaleStore((state) => state.language);

  const summary = summaryQuery.data;

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerBilling.subscriptionTitle') }} />

      {summaryQuery.isPending ? (
        <LoadingState />
      ) : summaryQuery.isError ? (
        <ErrorState error={summaryQuery.error} onRetry={() => void summaryQuery.refetch()} />
      ) : !summary?.subscription || !summary.plan ? (
        <EmptyState
          title={t('dealerBilling.noSubscriptionTitle')}
          description={t('dealerBilling.noSubscriptionDescription')}
          actionLabel={t('dealerBilling.viewPlans')}
          onAction={() => router.push('/(dealer)/settings/subscription/plans')}
        />
      ) : (
        <ScrollView contentContainerClassName="gap-4 pb-10">
          <Card>
            <CardContent className="gap-3">
              <View className="flex-row items-center justify-between">
                <Text variant="title">{summary.plan.name.toUpperCase()}</Text>
                <StatusBadge domain="subscription" status={summary.subscription.status} />
              </View>
              <Text variant="heading">
                {formatCurrency(summary.plan.price_amount, summary.plan.price_currency, language)}{' '}
                {t(`billing.interval.${summary.plan.billing_interval}`)}
              </Text>
              {summary.subscription.current_period_end && (
                <Text variant="caption" className="text-muted-foreground">
                  {t('dealerBilling.currentPeriodEnds', {
                    date: formatDate(summary.subscription.current_period_end, language),
                  })}
                </Text>
              )}

              <View className="gap-3 pt-2">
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
              </View>

              <Button
                label={t('dealerBilling.viewPlans')}
                onPress={() => router.push('/(dealer)/settings/subscription/plans')}
                className="mt-2"
              />
            </CardContent>
          </Card>

          <Pressable
            onPress={() => router.push('/(dealer)/settings/subscription/billing')}
            accessibilityRole="button"
          >
            <Card className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <Receipt size={20} color={mutedColor} />
                <Text variant="label">{t('dealerBilling.billingHistory')}</Text>
              </View>
              <ChevronRight size={18} color={mutedColor} />
            </Card>
          </Pressable>
        </ScrollView>
      )}
    </Screen>
  );
}
