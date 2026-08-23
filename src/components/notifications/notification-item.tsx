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

const ICON_BY_TYPE: Partial<Record<Notification['type'], LucideIcon>> = {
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
  SYSTEM_ALERT: AlertTriangle,
  SYSTEM_ANNOUNCEMENT: Megaphone,
  NEW_CAR_REQUEST: Tag,
  NEW_CAR_REQUEST_RESPONSE: Tag,
  CAR_REQUEST_STATUS: Tag,
};

const URGENT_TYPES: ReadonlySet<Notification['type']> = new Set(['CRITICAL_REPORT', 'SYSTEM_ALERT']);

export interface NotificationItemProps {
  notification: Notification;
  onPress?: () => void;
}

/** title/body are already plain, pre-localized text written at insert time by the server-side trigger that created the row -- no client-side i18n lookup for the content itself, only the relative-time label. */
export function NotificationItem({ notification, onPress }: NotificationItemProps) {
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');
  const destructiveColor = useThemeColor('destructive');
  const Icon = ICON_BY_TYPE[notification.type] ?? Bell;
  const isUrgent = URGENT_TYPES.has(notification.type);
  const iconColor = isUrgent ? destructiveColor : notification.is_read ? mutedColor : primaryColor;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className={`mx-4 my-1 flex-row items-start gap-3 rounded-2xl border p-3.5 ${
        notification.is_read ? 'border-border bg-card' : 'border-primary/20 bg-primary/5'
      }`}
    >
      <View
        className={`mt-0.5 h-10 w-10 items-center justify-center rounded-full ${
          isUrgent ? 'bg-destructive/10' : 'bg-secondary'
        }`}
      >
        <Icon size={19} color={iconColor} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text
          variant="label"
          className={notification.is_read ? 'text-muted-foreground' : 'font-bold'}
          numberOfLines={2}
        >
          {notification.title}
        </Text>
        {notification.body && (
          <Text variant="caption" numberOfLines={2}>
            {notification.body}
          </Text>
        )}
        <Text variant="caption" className="mt-0.5">
          {formatRelativeTime(notification.created_at, language)}
        </Text>
      </View>
      {!notification.is_read && <View className="mt-1.5 h-2 w-2 rounded-full bg-primary" />}
    </Pressable>
  );
}
