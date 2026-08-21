import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, View } from 'react-native';

import { ReferenceImages } from '@/components/carRequests/reference-images';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Select, type SelectOption } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import {
  useCarRequestForDealer,
  useCreateCarRequestResponse,
  useRespondableVehicles,
  useWithdrawCarRequestResponse,
} from '@/features/carRequests/useDealerCarRequests';
import { useMyShowroomIds } from '@/features/dealerContext/useDealerContext';
import { useLocaleStore } from '@/stores/localeStore';
import type { Car } from '@/types/car';
import type { CarRequestWithDetails } from '@/types/carRequest';
import { formatCurrency, formatNumber } from '@/utils/currency';
import { toAppError } from '@/utils/errors';

/**
 * Client-side relevance ordering over listRespondableVehicles()'s own
 * already-authorized result (same showroom-scoped set cars_select RLS
 * already permits, §6/§46) -- no new trust boundary, just reordering so
 * "Matching Vehicles" reads as intentional rather than "all my inventory,
 * newest first." Same model outweighs same brand; year/price bounds only
 * count when the request actually specified one and (for price) the
 * currencies match, since comparing raw IQD against USD would be meaningless.
 */
function scoreVehicleRelevance(vehicle: Car, request: CarRequestWithDetails): number {
  let score = 0;
  if (vehicle.model_id === request.model_id) score += 10;
  else if (vehicle.brand_id === request.brand_id) score += 4;

  if (request.min_year != null && vehicle.year >= request.min_year) score += 1;
  if (request.max_year != null && vehicle.year <= request.max_year) score += 1;

  if (vehicle.price_currency === request.currency) {
    if (request.min_price != null && vehicle.price_amount >= request.min_price) score += 1;
    if (request.max_price != null && vehicle.price_amount <= request.max_price) score += 1;
  }

  if (request.condition && vehicle.condition === request.condition) score += 2;
  if (request.body_type && vehicle.body_type === request.body_type) score += 2;
  if (request.fuel_type && vehicle.fuel_type === request.fuel_type) score += 1;
  if (request.transmission && vehicle.transmission === request.transmission) score += 1;

  return score;
}

export default function DealerCarRequestDetailsScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const language = useLocaleStore((state) => state.language);
  const [responding, setResponding] = useState(false);
  const [vehicleId, setVehicleId] = useState<string | undefined>();
  const [message, setMessage] = useState('');

  const requestQuery = useCarRequestForDealer(id);
  const showroomIdsQuery = useMyShowroomIds();
  const vehiclesQuery = useRespondableVehicles(showroomIdsQuery.data ?? []);
  const createResponseMutation = useCreateCarRequestResponse(id);
  const withdrawMutation = useWithdrawCarRequestResponse(id);

  const sendResponse = () => {
    if (!vehicleId) return;
    createResponseMutation.mutate(
      { requestId: id, vehicleId, message },
      {
        onSuccess: () => {
          toast.success(t('carRequest.respond.sentTitle'), t('carRequest.respond.sentBody'));
          setResponding(false);
          setVehicleId(undefined);
          setMessage('');
        },
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  const confirmWithdraw = (responseId: string) => {
    Alert.alert(t('carRequest.respond.withdrawTitle'), t('carRequest.respond.withdrawBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('carRequest.actions.withdrawResponse'),
        style: 'destructive',
        onPress: () =>
          withdrawMutation.mutate(responseId, {
            onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
          }),
      },
    ]);
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{ headerShown: true, title: t('carRequest.dealerCenter.requestDetails') }}
      />

      <QueryBoundary query={requestQuery}>
        {(request) => {
          const myShowroomIds = new Set(showroomIdsQuery.data ?? []);
          const myResponses = request.responses.filter((response) =>
            myShowroomIds.has(response.showroom_id),
          );
          const isActive = ['OPEN', 'MATCHING', 'RESPONSES_AVAILABLE'].includes(request.status);
          const hasLiveResponse = myResponses.some((response) => response.status !== 'WITHDRAWN');

          return (
            <ScrollView contentContainerClassName="gap-4 pb-10">
              <Card>
                <CardContent>
                  <View className="flex-row items-center justify-between">
                    <Text variant="title">
                      {request.brand_name} {request.model_name}
                    </Text>
                    <Badge label={t(`carRequest.status.${request.status}`)} />
                  </View>
                  <View className="flex-row flex-wrap gap-2 pt-2">
                    {(request.min_year || request.max_year) && (
                      <Badge
                        variant="secondary"
                        label={`${request.min_year ?? ''}–${request.max_year ?? ''}`}
                      />
                    )}
                    {(request.min_price || request.max_price) && (
                      <Badge
                        variant="secondary"
                        label={`${request.min_price ? formatCurrency(request.min_price, request.currency, language) : ''}–${request.max_price ? formatCurrency(request.max_price, request.currency, language) : ''}`}
                      />
                    )}
                    {request.condition && <Badge variant="secondary" label={request.condition} />}
                    {request.body_type && <Badge variant="secondary" label={request.body_type} />}
                    {request.fuel_type && <Badge variant="secondary" label={request.fuel_type} />}
                    {request.transmission && (
                      <Badge variant="secondary" label={request.transmission} />
                    )}
                    {request.exterior_color && (
                      <Badge variant="secondary" label={request.exterior_color} />
                    )}
                    {(request.min_mileage || request.max_mileage) && (
                      <Badge
                        variant="secondary"
                        label={`${formatNumber(request.min_mileage ?? 0, language)}–${request.max_mileage ? formatNumber(request.max_mileage, language) : ''} km`}
                      />
                    )}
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
                  {request.reference_image_urls.length > 0 && (
                    <>
                      <Separator className="my-3" />
                      <ReferenceImages paths={request.reference_image_urls} />
                    </>
                  )}
                </CardContent>
              </Card>

              {myResponses.length > 0 && (
                <View className="gap-2">
                  <Text variant="heading">{t('carRequest.respond.myResponses')}</Text>
                  {myResponses.map((response) => (
                    <Card key={response.id}>
                      <CardContent>
                        <View className="flex-row items-center justify-between">
                          <Text>{response.vehicle.title}</Text>
                          <Badge label={t(`carRequest.responseStatus.${response.status}`)} />
                        </View>
                        {response.status !== 'WITHDRAWN' && (
                          <Button
                            variant="outline"
                            size="sm"
                            label={t('carRequest.actions.withdrawResponse')}
                            onPress={() => confirmWithdraw(response.id)}
                            className="mt-2 self-start"
                          />
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </View>
              )}

              {isActive && !hasLiveResponse && !responding && (
                <Button
                  label={t('carRequest.respond.iHaveOne')}
                  onPress={() => setResponding(true)}
                />
              )}

              {isActive && responding && (
                <Card>
                  <CardContent>
                    <Text variant="heading">{t('carRequest.respond.title')}</Text>
                    <View className="mt-3 gap-3">
                      <Text variant="caption">{t('carRequest.respond.matchingHint')}</Text>
                      <Select
                        label={t('carRequest.respond.vehicle')}
                        placeholder={t('carRequest.respond.vehiclePlaceholder')}
                        options={[...(vehiclesQuery.data ?? [])]
                          .sort(
                            (a, b) =>
                              scoreVehicleRelevance(b, request) - scoreVehicleRelevance(a, request),
                          )
                          .map((vehicle): SelectOption => ({
                            label: `${vehicle.title} — ${formatCurrency(vehicle.price_amount, vehicle.price_currency, language)}`,
                            value: vehicle.id,
                          }))}
                        value={vehicleId}
                        onChange={setVehicleId}
                      />
                      <TextArea
                        label={t('carRequest.respond.message')}
                        placeholder={t('carRequest.respond.messagePlaceholder')}
                        value={message}
                        onChangeText={setMessage}
                        maxLength={1000}
                      />
                      <View className="flex-row gap-3">
                        <Button
                          variant="outline"
                          label={t('common.cancel')}
                          onPress={() => setResponding(false)}
                          className="flex-1"
                        />
                        <Button
                          label={t('carRequest.respond.send')}
                          onPress={sendResponse}
                          loading={createResponseMutation.isPending}
                          disabled={!vehicleId}
                          className="flex-1"
                        />
                      </View>
                    </View>
                  </CardContent>
                </Card>
              )}
            </ScrollView>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}
