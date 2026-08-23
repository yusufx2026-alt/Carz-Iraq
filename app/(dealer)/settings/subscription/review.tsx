import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import {
  usePlans,
  useRequestPlanChange,
  useSubscriptionSummary,
} from '@/features/subscriptions/useSubscriptions';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency } from '@/utils/currency';
import { toAppError } from '@/utils/errors';

export default function DealerPlanReviewScreen() {
  const { t } = useTranslation();
  const { planId } = useLocalSearchParams<{ planId: string }>();
  const { activeShowroomId } = useActiveShowroomId();
  const plansQuery = usePlans();
  const summaryQuery = useSubscriptionSummary(activeShowroomId);
  const requestPlanChangeMutation = useRequestPlanChange();
  const successColor = useThemeColor('success');
  const mutedColor = useThemeColor('mutedForeground');
  const language = useLocaleStore((state) => state.language);
  const isRtl = useLocaleStore((state) => state.isRtl);
  const [requested, setRequested] = useState(false);

  const newPlan = plansQuery.data?.find((plan) => plan.id === planId);
  const currentPlan = summaryQuery.data?.plan;

  const handleRequestPlan = () => {
    if (!activeShowroomId || !newPlan) return;
    requestPlanChangeMutation.mutate(
      { showroomId: activeShowroomId, requestedPlanId: newPlan.id },
      {
        onSuccess: () => setRequested(true),
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('dealerBilling.reviewTitle') }} />

      {plansQuery.isPending || summaryQuery.isPending ? (
        <LoadingState />
      ) : !newPlan ? (
        <EmptyState title={t('dealerBilling.plansTitle')} />
      ) : requested ? (
        <View className="flex-1 items-center justify-center gap-3 px-8">
          <CheckCircle2 size={48} color={successColor} />
          <Text variant="heading" className="text-center">
            {t('dealerBilling.requestedTitle')}
          </Text>
          <Text variant="caption" className="text-center">
            {t('dealerBilling.requestedBody')}
          </Text>
          <Button
            label={t('dealerBilling.done')}
            onPress={() => router.replace('/(dealer)/settings/subscription' as any)}
            className="mt-4 w-full"
          />
        </View>
      ) : (
        <ScrollView contentContainerClassName="gap-4 py-4 pb-10">
          <Card>
            <CardContent className="flex-row items-center justify-between gap-2">
              <View className="flex-1 gap-1">
                <Text variant="caption" className="text-muted-foreground">
                  {t('dealerBilling.reviewCurrentLabel')}
                </Text>
                <Text variant="label">{currentPlan?.name ?? '—'}</Text>
              </View>
              {isRtl ? (
                <ArrowLeft size={18} color={mutedColor} />
              ) : (
                <ArrowRight size={18} color={mutedColor} />
              )}
              <View className="flex-1 items-end gap-1">
                <Text variant="caption" className="text-muted-foreground">
                  {t('dealerBilling.reviewNewLabel')}
                </Text>
                <Text variant="label">{newPlan.name}</Text>
              </View>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="gap-1">
              <Text variant="title">
                {formatCurrency(newPlan.price_amount, newPlan.price_currency, language)}{' '}
                <Text variant="caption" className="text-muted-foreground">
                  {t(`billing.interval.${newPlan.billing_interval}`)}
                </Text>
              </Text>
              {newPlan.description && <Text variant="caption">{newPlan.description}</Text>}
            </CardContent>
          </Card>

          <Alert
            variant="info"
            title={t('dealerBilling.reviewDisclaimerTitle')}
            description={t('dealerBilling.reviewDisclaimerBody')}
          />

          <Button
            label={t('dealerBilling.requestButton')}
            onPress={handleRequestPlan}
            loading={requestPlanChangeMutation.isPending}
          />
        </ScrollView>
      )}
    </Screen>
  );
}
