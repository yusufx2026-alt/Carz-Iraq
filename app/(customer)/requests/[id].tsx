import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { ReferenceImages } from '@/components/carRequests/reference-images';
import { RequestCard } from '@/components/carRequests/request-card';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { PriceBadge } from '@/components/ui/price-badge';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useCarRequestRealtime } from '@/features/carRequests/useCarRequestRealtime';
import {
  useCancelCarRequest,
  useCarRequestDetails,
  useCloseCarRequest,
  useMarkCarRequestResponseViewed,
} from '@/features/carRequests/useCarRequests';
import { useGetOrCreateConversation } from '@/features/messages/useConversation';
import { useLocaleStore } from '@/stores/localeStore';
import { formatNumber } from '@/utils/currency';
import { toAppError } from '@/utils/errors';

export default function CarRequestDetailsScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const requestQuery = useCarRequestDetails(id);
  const cancelMutation = useCancelCarRequest();
  const closeMutation = useCloseCarRequest();
  const markViewedMutation = useMarkCarRequestResponseViewed(id);
  const contactDealerMutation = useGetOrCreateConversation();
  const [confirmCancelVisible, setConfirmCancelVisible] = useState(false);
  const [confirmCloseVisible, setConfirmCloseVisible] = useState(false);

  useCarRequestRealtime(id);

  const unviewedResponseIds = (requestQuery.data?.responses ?? [])
    .filter((response) => response.status === 'SENT')
    .map((response) => response.id);
  useEffect(() => {
    unviewedResponseIds.forEach((responseId) => markViewedMutation.mutate(responseId));
    // Only re-run when the set of unviewed responses actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unviewedResponseIds.join(',')]);

  const runCancel = () => {
    setConfirmCancelVisible(false);
    cancelMutation.mutate(id, {
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const runClose = () => {
    setConfirmCloseVisible(false);
    closeMutation.mutate(id, {
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const contactDealer = (showroomId: string, carId: string) => {
    if (!userId) return;
    contactDealerMutation.mutate(
      { customerId: userId, showroomId, carId },
      {
        onSuccess: (conversation) => router.push(`/(customer)/conversations/${conversation.id}`),
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('carRequest.details.title') }} />

      <QueryBoundary query={requestQuery}>
        {(request) => {
          const isActive = ['OPEN', 'MATCHING', 'RESPONSES_AVAILABLE'].includes(request.status);
          const canCancel = isActive && request.response_count === 0;

          return (
            <ScrollView contentContainerClassName="gap-4 pb-10">
              <RequestCard request={request} />

              {request.reference_image_urls.length > 0 && (
                <View className="gap-2">
                  <Text variant="heading">{t('carRequest.fields.referenceImages')}</Text>
                  <ReferenceImages paths={request.reference_image_urls} />
                </View>
              )}

              {(request.condition || request.governorate || request.description) && (
                <Card>
                  <CardContent>
                    <View className="flex-row flex-wrap gap-2">
                      {request.condition && <Badge variant="secondary" label={request.condition} />}
                      {request.governorate && (
                        <Badge
                          variant="secondary"
                          label={t(`governorates.${request.governorate}`, request.governorate)}
                        />
                      )}
                    </View>
                    {request.description && (
                      <>
                        <Separator className="my-3" />
                        <Text variant="caption">{request.description}</Text>
                      </>
                    )}
                  </CardContent>
                </Card>
              )}

              {isActive && (
                <View className="flex-row gap-3">
                  {canCancel && (
                    <Button
                      variant="outline"
                      label={t('carRequest.actions.cancelRequest')}
                      onPress={() => setConfirmCancelVisible(true)}
                      loading={cancelMutation.isPending}
                      className="flex-1"
                    />
                  )}
                  <Button
                    variant="secondary"
                    label={t('carRequest.actions.closeRequest')}
                    onPress={() => setConfirmCloseVisible(true)}
                    loading={closeMutation.isPending}
                    className="flex-1"
                  />
                </View>
              )}

              <Text variant="heading">
                {t('carRequest.details.responsesHeading', { count: request.responses.length })}
              </Text>

              {request.responses.length === 0 && (
                <Text variant="caption">{t('carRequest.details.noResponsesYet')}</Text>
              )}

              {request.responses
                .filter((response) => response.status !== 'WITHDRAWN')
                .map((response) => (
                  <Card key={response.id}>
                    <CardContent>
                      <Text variant="heading">{response.showroom_name}</Text>
                      <Text>{response.vehicle.title}</Text>
                      <View className="flex-row flex-wrap gap-2 pt-1">
                        <PriceBadge
                          amount={response.vehicle.price_amount}
                          currency={response.vehicle.price_currency}
                        />
                        <Badge
                          variant="secondary"
                          label={`${formatNumber(response.vehicle.mileage_km, language)} km`}
                        />
                      </View>
                      {response.message && (
                        <Text variant="caption" className="pt-2">
                          {response.message}
                        </Text>
                      )}
                      <View className="mt-3 flex-row gap-2">
                        <Button
                          variant="outline"
                          label={t('carRequest.actions.viewVehicle')}
                          onPress={() => router.push(`/(customer)/cars/${response.vehicle.id}`)}
                          className="flex-1"
                        />
                        <Button
                          label={t('carRequest.actions.contactDealer')}
                          onPress={() => contactDealer(response.showroom_id, response.vehicle.id)}
                          loading={contactDealerMutation.isPending}
                          className="flex-1"
                        />
                      </View>
                    </CardContent>
                  </Card>
                ))}
            </ScrollView>
          );
        }}
      </QueryBoundary>

      <ConfirmationDialog
        visible={confirmCancelVisible}
        onClose={() => setConfirmCancelVisible(false)}
        onConfirm={runCancel}
        title={t('carRequest.details.cancelTitle')}
        description={t('carRequest.details.cancelBody')}
        confirmLabel={t('carRequest.actions.cancelRequest')}
        destructive
        loading={cancelMutation.isPending}
      />
      <ConfirmationDialog
        visible={confirmCloseVisible}
        onClose={() => setConfirmCloseVisible(false)}
        onConfirm={runClose}
        title={t('carRequest.details.closeTitle')}
        description={t('carRequest.details.closeBody')}
        confirmLabel={t('carRequest.actions.closeRequest')}
        loading={closeMutation.isPending}
      />
    </Screen>
  );
}
