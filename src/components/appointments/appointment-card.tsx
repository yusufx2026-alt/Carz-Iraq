import { Calendar } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Card } from '@/components/ui/card';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import type { Appointment } from '@/types/appointment';
import { formatDateTime } from '@/utils/time';

export interface AppointmentCardProps {
  appointment: Appointment;
  vehicleTitle?: string | null;
  showroomName?: string;
  /** The dealer-side view's own subtitle piece -- who the appointment is with, since the dealer already knows which of their own showrooms it's for (see appointments.service.ts's attachDealerAppointmentDisplay()). */
  customerName?: string;
  onPress?: () => void;
}

export function AppointmentCard({
  appointment,
  vehicleTitle,
  showroomName,
  customerName,
  onPress,
}: AppointmentCardProps) {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const mutedColor = useThemeColor('mutedForeground');
  const subtitle = [customerName, vehicleTitle, showroomName].filter(Boolean).join(' · ');

  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <Card className="gap-2">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1 gap-0.5">
            <Text variant="label">{t(`appointment.type.${appointment.appointment_type}`)}</Text>
            {subtitle && (
              <Text variant="caption" numberOfLines={1}>
                {subtitle}
              </Text>
            )}
          </View>
          <StatusBadge domain="appointment" status={appointment.status} />
        </View>
        <View className="flex-row items-center gap-1.5">
          <Calendar size={14} color={mutedColor} />
          <Text variant="caption">{formatDateTime(appointment.scheduled_for, language)}</Text>
        </View>
      </Card>
    </Pressable>
  );
}
