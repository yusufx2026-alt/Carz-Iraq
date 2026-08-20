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
  useCompleteAppointment,
  useConfirmAppointment,
  useDealerAppointmentDetail,
  useDealerCancelAppointment,
  useDeclineAppointment,
  useMarkAppointmentNoShow,
  useRequestAppointmentReschedule,
} from '@/features/appointments/useAppointments';
import { useAuth } from '@/features/auth/useAuth';
import { useLocaleStore } from '@/stores/localeStore';
import { toAppError } from '@/utils/errors';
import { formatDateTime } from '@/utils/time';

type ActiveDialog = 'cancel' | 'decline' | 'reschedule' | null;

export default function DealerAppointmentDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const appointmentQuery = useDealerAppointmentDetail(id);

  const confirmMutation = useConfirmAppointment(id);
  const declineMutation = useDeclineAppointment(id);
  const cancelMutation = useDealerCancelAppointment(id);
  const completeMutation = useCompleteAppointment(id);
  const noShowMutation = useMarkAppointmentNoShow(id);
  const rescheduleMutation = useRequestAppointmentReschedule(id);

  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);
  const [note, setNote] = useState('');
  const [newSlot, setNewSlot] = useState<string | null>(null);

  const closeDialog = () => {
    setActiveDialog(null);
    setNote('');
    setNewSlot(null);
  };

  const runConfirm = () => {
    if (!userId) return;
    confirmMutation.mutate(userId, {
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const runDecline = () => {
    if (!userId) return;
    declineMutation.mutate(
      { dealerId: userId, note: note.trim() || undefined },
      {
        onSuccess: closeDialog,
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  const runCancel = () => {
    if (!userId || !note.trim()) return;
    cancelMutation.mutate(
      { dealerId: userId, reason: note.trim() },
      {
        onSuccess: closeDialog,
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  const runComplete = () => {
    if (!userId) return;
    completeMutation.mutate(userId, {
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const runNoShow = () => {
    if (!userId) return;
    noShowMutation.mutate(userId, {
      onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
    });
  };

  const runReschedule = () => {
    if (!newSlot) return;
    rescheduleMutation.mutate(newSlot, {
      onSuccess: closeDialog,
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
          const isRescheduled = appointment.status === 'RESCHEDULED';
          const isPast = new Date(appointment.scheduled_for) < new Date();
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
                    <Text>{appointment.customer_name}</Text>
                    {appointment.car_title && (
                      <Button
                        variant="outline"
                        size="sm"
                        label={`${t('appointment.actions.viewVehicle')} · ${appointment.car_title}`}
                        onPress={() => router.push(`/(dealer)/cars/${appointment.car_id}`)}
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
                      <Text variant="label">{t('dealerAppointments.dealerNoteLabel')}</Text>
                      <Text variant="caption" className="pt-1">
                        {appointment.dealer_notes}
                      </Text>
                    </CardContent>
                  </Card>
                )}

                {(appointment.status === 'CANCELLED' || appointment.status === 'DECLINED') &&
                  cancelReasonText && (
                    <Card className="border-destructive">
                      <CardContent>
                        <Text variant="label">{t('appointment.detail.cancelReasonLabel')}</Text>
                        <Text variant="caption" className="pt-1">
                          {cancelReasonText}
                        </Text>
                      </CardContent>
                    </Card>
                  )}

                {(isPending || isRescheduled) && (
                  <View className="flex-row gap-3">
                    <Button
                      variant="outline"
                      label={t('dealerAppointments.actions.decline')}
                      onPress={() => setActiveDialog('decline')}
                      className="flex-1"
                    />
                    <Button
                      label={t('dealerAppointments.actions.confirm')}
                      onPress={runConfirm}
                      loading={confirmMutation.isPending}
                      className="flex-1"
                    />
                  </View>
                )}

                {isConfirmed && (
                  <>
                    <View className="flex-row gap-3">
                      <Button
                        variant="outline"
                        label={t('dealerAppointments.actions.reschedule')}
                        onPress={() => setActiveDialog('reschedule')}
                        className="flex-1"
                      />
                      <Button
                        label={t('dealerAppointments.actions.complete')}
                        onPress={runComplete}
                        loading={completeMutation.isPending}
                        className="flex-1"
                      />
                    </View>
                    {isPast && (
                      <Button
                        variant="outline"
                        label={t('dealerAppointments.actions.markNoShow')}
                        onPress={runNoShow}
                        loading={noShowMutation.isPending}
                      />
                    )}
                  </>
                )}

                {(isPending || isConfirmed || isRescheduled) && (
                  <Button
                    variant="ghost"
                    label={t('appointment.actions.cancel')}
                    onPress={() => setActiveDialog('cancel')}
                  />
                )}
              </ScrollView>

              <Dialog
                visible={activeDialog === 'decline'}
                onClose={closeDialog}
                title={t('dealerAppointments.declineTitle')}
                footer={
                  <>
                    <Button
                      variant="outline"
                      label={t('common.cancel')}
                      onPress={closeDialog}
                      disabled={declineMutation.isPending}
                    />
                    <Button
                      variant="destructive"
                      label={t('dealerAppointments.actions.decline')}
                      onPress={runDecline}
                      loading={declineMutation.isPending}
                    />
                  </>
                }
              >
                <TextArea
                  label={t('dealerAppointments.noteLabel')}
                  placeholder={t('dealerAppointments.notePlaceholder')}
                  value={note}
                  onChangeText={setNote}
                  maxLength={500}
                />
              </Dialog>

              <Dialog
                visible={activeDialog === 'cancel'}
                onClose={closeDialog}
                title={t('appointment.detail.cancelTitle')}
                footer={
                  <>
                    <Button
                      variant="outline"
                      label={t('common.cancel')}
                      onPress={closeDialog}
                      disabled={cancelMutation.isPending}
                    />
                    <Button
                      variant="destructive"
                      label={t('appointment.detail.cancelSubmit')}
                      onPress={runCancel}
                      loading={cancelMutation.isPending}
                      disabled={!note.trim()}
                    />
                  </>
                }
              >
                <TextArea
                  label={t('appointment.detail.cancelReasonLabel')}
                  placeholder={t('appointment.detail.cancelReasonPlaceholder')}
                  value={note}
                  onChangeText={setNote}
                  maxLength={500}
                />
              </Dialog>

              <Dialog
                visible={activeDialog === 'reschedule'}
                onClose={closeDialog}
                title={t('appointment.detail.rescheduleTitle')}
                footer={
                  <>
                    <Button
                      variant="outline"
                      label={t('common.cancel')}
                      onPress={closeDialog}
                      disabled={rescheduleMutation.isPending}
                    />
                    <Button
                      label={t('common.confirm')}
                      onPress={runReschedule}
                      loading={rescheduleMutation.isPending}
                      disabled={!newSlot}
                    />
                  </>
                }
              >
                {appointment.branch_id ? (
                  <SlotPicker
                    branchId={appointment.branch_id}
                    appointmentType={appointment.appointment_type}
                    selectedSlot={newSlot}
                    onSelectSlot={setNewSlot}
                  />
                ) : (
                  <Text variant="caption">{t('appointment.booking.noBranchDescription')}</Text>
                )}
              </Dialog>
            </>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}
