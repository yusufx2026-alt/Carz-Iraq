import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { SlotPicker } from '@/components/appointments/slot-picker';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import {
  useAppointmentDetail,
  useCancelAppointment,
  useRequestAppointmentReschedule,
  useUpdatePendingAppointmentTime,
} from '@/features/appointments/useAppointments';
import { useLocaleStore } from '@/stores/localeStore';
import { toAppError } from '@/utils/errors';
import { formatDateTime } from '@/utils/time';

export default function AppointmentDetailsScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const language = useLocaleStore((state) => state.language);
  const appointmentQuery = useAppointmentDetail(id);
  const cancelMutation = useCancelAppointment(id);
  const rescheduleMutation = useRequestAppointmentReschedule(id);
  const updateTimeMutation = useUpdatePendingAppointmentTime(id);

  const [cancelVisible, setCancelVisible] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [pickingNewTime, setPickingNewTime] = useState(false);
  const [newSlot, setNewSlot] = useState<string | null>(null);

  const runCancel = () => {
    if (!cancelReason.trim()) return;
    cancelMutation.mutate(cancelReason.trim(), {
      onSuccess: () => {
        setCancelVisible(false);
        setCancelReason('');
      },
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const confirmNewTime = (isPending: boolean) => {
    if (!newSlot) return;
    const mutation = isPending ? updateTimeMutation : rescheduleMutation;
    mutation.mutate(newSlot, {
      onSuccess: () => {
        setPickingNewTime(false);
        setNewSlot(null);
      },
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('appointment.detail.title') }} />

      <QueryBoundary query={appointmentQuery}>
        {(appointment) => {
          const isPending = appointment.status === 'PENDING';
          const isConfirmed = appointment.status === 'CONFIRMED';
          const canCancel = isPending || isConfirmed || appointment.status === 'RESCHEDULED';
          const canChangeTime = (isPending || isConfirmed) && !!appointment.branch_id;
          const cancelReasonText =
            appointment.admin_cancel_reason ??
            appointment.dealer_cancel_reason ??
            appointment.customer_cancel_reason;

          return (
            <>
              <ScrollView contentContainerClassName="gap-4 pb-10">
                <Card>
                  <CardContent className="gap-2">
                    <View className="flex-row items-center justify-between gap-2">
                      <Text variant="heading">
                        {t(`appointment.type.${appointment.appointment_type}`)}
                      </Text>
                      <StatusBadge domain="appointment" status={appointment.status} />
                    </View>
                    <Text>{appointment.showroom_name}</Text>
                    {appointment.car_title && (
                      <Button
                        variant="outline"
                        size="sm"
                        label={`${t('appointment.actions.viewVehicle')} · ${appointment.car_title}`}
                        onPress={() => router.push(`/(customer)/cars/${appointment.car_id}`)}
                        className="self-start"
                      />
                    )}
                    <Separator className="my-1" />
                    <Text variant="label">{t('appointment.scheduleFor')}</Text>
                    <Text>{formatDateTime(appointment.scheduled_for, language)}</Text>
                    {appointment.original_scheduled_for !== appointment.scheduled_for && (
                      <Text variant="caption">
                        {t('appointment.detail.originalTime')}:{' '}
                        {formatDateTime(appointment.original_scheduled_for, language)}
                      </Text>
                    )}
                  </CardContent>
                </Card>

                {appointment.notes && (
                  <Card>
                    <CardContent>
                      <Text variant="label">{t('appointment.detail.notes')}</Text>
                      <Text variant="caption" className="pt-1">
                        {appointment.notes}
                      </Text>
                    </CardContent>
                  </Card>
                )}

                {appointment.dealer_notes && (
                  <Card>
                    <CardContent>
                      <Text variant="label">{t('appointment.detail.dealerNote')}</Text>
                      <Text variant="caption" className="pt-1">
                        {appointment.dealer_notes}
                      </Text>
                    </CardContent>
                  </Card>
                )}

                {appointment.status === 'CANCELLED' && cancelReasonText && (
                  <Card className="border-destructive">
                    <CardContent>
                      <Text variant="label">{t('appointment.detail.cancelReasonLabel')}</Text>
                      <Text variant="caption" className="pt-1">
                        {cancelReasonText}
                      </Text>
                    </CardContent>
                  </Card>
                )}

                {canChangeTime && (
                  <Card>
                    <CardContent className="gap-3">
                      {!pickingNewTime ? (
                        <Button
                          variant="outline"
                          label={
                            isPending
                              ? t('appointment.actions.editTime')
                              : t('appointment.actions.reschedule')
                          }
                          onPress={() => setPickingNewTime(true)}
                        />
                      ) : (
                        <>
                          <Text variant="heading">{t('appointment.detail.rescheduleTitle')}</Text>
                          <SlotPicker
                            branchId={appointment.branch_id as string}
                            appointmentType={appointment.appointment_type}
                            selectedSlot={newSlot}
                            onSelectSlot={setNewSlot}
                          />
                          <View className="flex-row gap-3">
                            <Button
                              variant="outline"
                              label={t('common.cancel')}
                              onPress={() => {
                                setPickingNewTime(false);
                                setNewSlot(null);
                              }}
                              className="flex-1"
                            />
                            <Button
                              label={t('common.confirm')}
                              onPress={() => confirmNewTime(isPending)}
                              loading={
                                isPending
                                  ? updateTimeMutation.isPending
                                  : rescheduleMutation.isPending
                              }
                              disabled={!newSlot}
                              className="flex-1"
                            />
                          </View>
                        </>
                      )}
                    </CardContent>
                  </Card>
                )}

                {canCancel && (
                  <Button
                    variant="outline"
                    label={t('appointment.actions.cancel')}
                    onPress={() => setCancelVisible(true)}
                  />
                )}
              </ScrollView>

              <Dialog
                visible={cancelVisible}
                onClose={() => setCancelVisible(false)}
                title={t('appointment.detail.cancelTitle')}
                footer={
                  <>
                    <Button
                      variant="outline"
                      label={t('common.cancel')}
                      onPress={() => setCancelVisible(false)}
                      disabled={cancelMutation.isPending}
                    />
                    <Button
                      variant="destructive"
                      label={t('appointment.detail.cancelSubmit')}
                      onPress={runCancel}
                      loading={cancelMutation.isPending}
                      disabled={!cancelReason.trim()}
                    />
                  </>
                }
              >
                <TextArea
                  label={t('appointment.detail.cancelReasonLabel')}
                  placeholder={t('appointment.detail.cancelReasonPlaceholder')}
                  value={cancelReason}
                  onChangeText={setCancelReason}
                  maxLength={500}
                />
              </Dialog>
            </>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}
