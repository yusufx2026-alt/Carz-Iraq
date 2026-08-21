import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Text } from '@/components/ui/text';
import {
  useAppointmentAvailability,
  useAppointmentBookingWindowDays,
} from '@/features/appointments/useAppointments';
import { useLocaleStore } from '@/stores/localeStore';
import type { AppointmentTypeEnum } from '@/types/database.types';
import { cn } from '@/utils/cn';
import { formatDayChip, formatTime, toLocalDateString } from '@/utils/time';

export interface SlotPickerProps {
  branchId: string;
  appointmentType: AppointmentTypeEnum;
  /** The currently-selected slot's full ISO timestamp, or null if none chosen yet. */
  selectedSlot: string | null;
  onSelectSlot: (isoSlot: string) => void;
}

/**
 * Day chips (respecting appointments.max_advance_booking_days) followed by
 * time chips (from get_appointment_availability() for whichever day is
 * selected) -- shared by the initial booking flow and the "request
 * reschedule" action on an existing appointment, both of which need exactly
 * this same "pick a day, then pick one of the server-computed open slots"
 * interaction. No date-picker dependency: the customer can only ever select
 * what the server already says is free, so there's no client/server
 * mismatch to guard against.
 */
export function SlotPicker({
  branchId,
  appointmentType,
  selectedSlot,
  onSelectSlot,
}: SlotPickerProps) {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const windowQuery = useAppointmentBookingWindowDays();
  const [selectedDate, setSelectedDate] = useState<string | null>(null);

  const windowDays = windowQuery.data ?? 60;
  const today = new Date();
  const days = Array.from({ length: windowDays }, (_, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() + index);
    return date;
  });

  const availabilityQuery = useAppointmentAvailability(branchId, selectedDate, appointmentType);

  return (
    <View className="gap-3">
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        <View className="flex-row gap-2">
          {days.map((date) => {
            const dateStr = toLocalDateString(date);
            const isSelected = selectedDate === dateStr;
            const { weekday, day } = formatDayChip(date, language);
            return (
              <Pressable
                key={dateStr}
                onPress={() => setSelectedDate(dateStr)}
                accessibilityRole="button"
                className={cn(
                  'items-center rounded-lg border px-3 py-2',
                  isSelected ? 'border-primary bg-primary' : 'border-border bg-card',
                )}
              >
                <Text
                  variant="caption"
                  className={isSelected ? 'text-primary-foreground' : 'text-muted-foreground'}
                >
                  {weekday}
                </Text>
                <Text
                  variant="label"
                  className={isSelected ? 'text-primary-foreground' : 'text-foreground'}
                >
                  {day}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {selectedDate && (
        <QueryBoundary
          query={availabilityQuery}
          isEmpty={(slots) => slots.length === 0}
          emptyTitle={t('appointment.booking.noSlotsTitle')}
          emptyDescription={t('appointment.booking.noSlotsDescription')}
        >
          {(slots) => (
            <View className="flex-row flex-wrap gap-2">
              {slots.map((slot) => {
                const isSelected = selectedSlot === slot;
                return (
                  <Pressable
                    key={slot}
                    onPress={() => onSelectSlot(slot)}
                    accessibilityRole="button"
                    className={cn(
                      'rounded-full border px-3 py-1.5',
                      isSelected ? 'border-primary bg-primary' : 'border-border bg-card',
                    )}
                  >
                    <Text
                      variant="caption"
                      className={cn(
                        'font-semibold',
                        isSelected ? 'text-primary-foreground' : 'text-foreground',
                      )}
                    >
                      {formatTime(slot, language)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </QueryBoundary>
      )}
    </View>
  );
}
