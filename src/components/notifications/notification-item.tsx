import {
  AlertTriangle,
  Bell,
  Calendar,
  Car,
  Flag,
  Megaphone,
  MessageCircle,
  ShieldCheck,
  Tag,
  TrendingDown,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import type { Notification } from '@/types/notification';
import { formatRelativeTime } from '@/utils/time';

const ICON_BY_TYPE: Record<Notification['type'], LucideIcon> = {
  MESSAGE: MessageCircle,
  APPOINTMENT: Calendar,
  LISTING_STATUS: Car,
  FAVORITE_PRICE_DROP: TrendingDown,
  REPORT_UPDATE: Flag,
  VERIFICATION: ShieldCheck,
  SYSTEM: Bell,
  NEW_DEALER: ShieldCheck,
  NEW_SHOWROOM: ShieldCheck,
  NEW_VEHICLE_SUBMISSION: Car,
  NEW_REPORT: Flag,
  CRITICAL_REPORT: AlertTriangle,
  APPOINTMENT_CONFLICT: AlertTriangle,
  SYSTEM_ALERT: AlertTriangle,
  SYSTEM_ANNOUNCEMENT: Megaphone,
  NEW_CAR_REQUEST: Tag,
  NEW_CAR_REQUEST_RESPONSE: Tag,
  CAR_REQUEST_STATUS: Tag,
};

export interface NotificationItemProps {
  notification: Notification;
  onPress?: () => void;
}

/** title/body are already plain, pre-localized text written at insert time by the server-side trigger that created the row -- no client-side i18n lookup for the content itself, only the relative-time label. */
export function NotificationItem({ notification, onPress }: NotificationItemProps) {
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');
  const Icon = ICON_BY_TYPE[notification.type] ?? Bell;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row items-start gap-3 py-3"
    >
      <View className="mt-0.5 h-9 w-9 items-center justify-center rounded-full bg-secondary">
        <Icon size={18} color={notification.is_read ? mutedColor : primaryColor} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text
          variant="label"
          className={notification.is_read ? 'text-muted-foreground' : undefined}
          numberOfLines={2}
        >
          {notification.title}
        </Text>
        {notification.body && (
          <Text variant="caption" numberOfLines={2}>
            {notification.body}
          </Text>
        )}
        <Text variant="caption">{formatRelativeTime(notification.created_at, language)}</Text>
      </View>
      {!notification.is_read && <View className="mt-1.5 h-2 w-2 rounded-full bg-primary" />}
    </Pressable>
  );
}
