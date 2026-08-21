import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { SlotPicker } from '@/components/appointments/slot-picker';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { Select, type SelectOption } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { TextArea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { APPOINTMENT_TYPES, type AppointmentType } from '@/constants/statuses';
import { useRequestAppointment } from '@/features/appointments/useAppointments';
import { useAuth } from '@/features/auth/useAuth';
import { useCar } from '@/features/cars/useCars';
import { toAppError } from '@/utils/errors';

export default function BookAppointmentScreen() {
  const { t } = useTranslation();
  const { carId } = useLocalSearchParams<{ carId: string }>();
  const { userId } = useAuth();
  const carQuery = useCar(carId);
  const [appointmentType, setAppointmentType] = useState<AppointmentType>('SHOWROOM_VISIT');
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [notes, setNotes] = useState('');
  const requestMutation = useRequestAppointment();

  const typeOptions: SelectOption<AppointmentType>[] = APPOINTMENT_TYPES.map((code) => ({
    label: t(`appointment.type.${code}`),
    value: code,
  }));

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('appointment.booking.title') }} />
      <QueryBoundary query={carQuery}>
        {(car) => {
          const branch = car.branch;
          if (!branch) {
            return (
              <EmptyState
                title={t('appointment.booking.noBranchTitle')}
                description={t('appointment.booking.noBranchDescription')}
              />
            );
          }

          const submit = () => {
            if (!userId || !selectedSlot) return;
            requestMutation.mutate(
              {
                customer_id: userId,
                showroom_id: car.showroom_id,
                branch_id: branch.id,
                car_id: car.id,
                appointment_type: appointmentType,
                scheduled_for: selectedSlot,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  toast.success(
                    t('appointment.booking.submittedTitle'),
                    t('appointment.booking.submittedBody'),
                  );
                  router.replace(`/(customer)/appointments/${created.id}`);
                },
                onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
              },
            );
          };

          return (
            <ScrollView contentContainerClassName="gap-4 pb-10" keyboardShouldPersistTaps="handled">
              <Text variant="heading">{car.title}</Text>

              <Select
                label={t('appointment.booking.typeLabel')}
                options={typeOptions}
                value={appointmentType}
                onChange={(value) => {
                  setAppointmentType(value);
                  setSelectedSlot(null);
                }}
              />

              <View className="gap-2">
                <Text variant="label">
                  {t('appointment.booking.dateLabel')} · {t('appointment.booking.timeLabel')}
                </Text>
                <SlotPicker
                  branchId={branch.id}
                  appointmentType={appointmentType}
                  selectedSlot={selectedSlot}
                  onSelectSlot={setSelectedSlot}
                />
              </View>

              <TextArea
                label={t('appointment.booking.notesLabel')}
                placeholder={t('appointment.booking.notesPlaceholder')}
                value={notes}
                onChangeText={setNotes}
                maxLength={500}
              />

              <Button
                label={t('appointment.booking.submit')}
                onPress={submit}
                loading={requestMutation.isPending}
                disabled={!selectedSlot}
              />
            </ScrollView>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}
