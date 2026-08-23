import { router, Stack } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import type { LanguageCode } from '@/constants/languages';
import {
  useActiveShowroomId,
  useCanManageShowroom,
} from '@/features/dealerContext/useDealerContext';
import { usePlans, useSubscriptionSummary } from '@/features/subscriptions/useSubscriptions';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import type { SubscriptionPlan } from '@/types/billing';
import { formatCurrency } from '@/utils/currency';

export default function DealerPlansScreen() {
  const { t } = useTranslation();
  const { activeShowroomId } = useActiveShowroomId();
  const plansQuery = usePlans();
  const summaryQuery = useSubscriptionSummary(activeShowroomId);
  const canManageQuery = useCanManageShowroom(activeShowroomId);
  const successColor = useThemeColor('success');
  const language = useLocaleStore((state) => state.language);

  const currentPlanId = summaryQuery.data?.subscription?.plan_id ?? null;
  const canManage = canManageQuery.data ?? false;

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerBilling.plansTitle') }} />

      {plansQuery.isPending ? (
        <LoadingState />
      ) : plansQuery.isError ? (
        <ErrorState error={plansQuery.error} onRetry={() => void plansQuery.refetch()} />
      ) : (
        <ScrollView contentContainerClassName="gap-4 pb-10">
          {!canManage && <Alert variant="info" title={t('dealerBilling.managerOnlyNote')} />}

          {plansQuery.data.map((plan) => (
            <PlanCard
              key={plan.id}
              plan={plan}
              isCurrent={plan.id === currentPlanId}
              canSelect={canManage && plan.id !== currentPlanId}
              language={language}
              successColor={successColor}
              onSelect={() =>
                router.push({
                  pathname: '/(dealer)/settings/subscription/review' as any,
                  params: { planId: plan.id },
                })
              }
            />
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

function PlanCard({
  plan,
  isCurrent,
  canSelect,
  language,
  successColor,
  onSelect,
}: {
  plan: SubscriptionPlan;
  isCurrent: boolean;
  canSelect: boolean;
  language: LanguageCode;
  successColor: string;
  onSelect: () => void;
}) {
  const { t } = useTranslation();

  return (
    <Card>
      <CardContent className="gap-3">
        <View className="flex-row items-center justify-between">
          <Text variant="heading">{plan.name}</Text>
          {isCurrent && <Badge variant="success" label={t('dealerBilling.currentPlanBadge')} />}
        </View>
        <Text variant="title">
          {formatCurrency(plan.price_amount, plan.price_currency, language)}{' '}
          <Text variant="caption" className="text-muted-foreground">
            {t(`billing.interval.${plan.billing_interval}`)}
          </Text>
        </Text>
        {plan.description && <Text variant="caption">{plan.description}</Text>}

        <View className="gap-2 pt-1">
          <FeatureRow
            iconColor={successColor}
            label={
              plan.max_active_listings == null
                ? t('dealerBilling.features.listingsUnlimited')
                : t('dealerBilling.features.listings', { count: plan.max_active_listings })
            }
          />
          <FeatureRow
            iconColor={successColor}
            label={
              plan.max_branches == null
                ? t('dealerBilling.features.branchesUnlimited')
                : t('dealerBilling.features.branches', { count: plan.max_branches })
            }
          />
          <FeatureRow
            iconColor={successColor}
            label={
              plan.max_staff == null
                ? t('dealerBilling.features.staffUnlimited')
                : t('dealerBilling.features.staff', { count: plan.max_staff })
            }
          />
        </View>

        {canSelect && (
          <Button
            variant="outline"
            label={t('dealerBilling.selectPlan')}
            onPress={onSelect}
            className="mt-2"
          />
        )}
      </CardContent>
    </Card>
  );
}

function FeatureRow({ iconColor, label }: { iconColor: string; label: string }) {
  return (
    <View className="flex-row items-center gap-2">
      <Check size={16} color={iconColor} />
      <Text variant="caption">{label}</Text>
    </View>
  );
}
