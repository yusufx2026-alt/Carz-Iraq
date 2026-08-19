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
  onPress?: () => void;
}

export function AppointmentCard({
  appointment,
  vehicleTitle,
  showroomName,
  onPress,
}: AppointmentCardProps) {
  const { t } = useTranslation();
  const language = useLocaleStore((state) => state.language);
  const mutedColor = useThemeColor('mutedForeground');

  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      <Card className="gap-2">
        <View className="flex-row items-start justify-between gap-2">
          <View className="flex-1 gap-0.5">
            <Text variant="label">{t(`appointment.type.${appointment.appointment_type}`)}</Text>
            {(vehicleTitle || showroomName) && (
              <Text variant="caption" numberOfLines={1}>
                {[vehicleTitle, showroomName].filter(Boolean).join(' · ')}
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
