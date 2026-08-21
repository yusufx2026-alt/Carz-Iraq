import { router } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { useAuth } from '@/features/auth/useAuth';
import { useUnreadNotificationCount } from '@/features/notifications/useNotifications';
import { useThemeColor } from '@/hooks/useThemeColor';

/**
 * The bell icon a header mounts (wired into Home's header in Prompt 31 phase
 * C, and the Dealer Dashboard's header in Prompt 32 phase C) -- shares its
 * unread-count query with whichever role's Notification Center screen, so
 * there is exactly one live query/subscription behind both, not one per
 * consumer. Routes by appArea rather than hardcoding the customer path.
 */
export function NotificationBell() {
  const { t } = useTranslation();
  const { userId, appArea } = useAuth();
  const { data: unreadCount = 0 } = useUnreadNotificationCount(userId);
  const foreground = useThemeColor('foreground');

  return (
    <Pressable
      onPress={() =>
        router.push(appArea === 'dealer' ? '/(dealer)/notifications' : '/(customer)/notifications')
      }
      accessibilityRole="button"
      accessibilityLabel={t('notifications.title')}
      className="relative h-10 w-10 items-center justify-center"
    >
      <Bell size={22} color={foreground} />
      {unreadCount > 0 && (
        <Badge
          label={unreadCount > 9 ? '9+' : String(unreadCount)}
          variant="destructive"
          className="absolute min-w-[18px] items-center px-1 py-0.5"
          style={{ top: 0, insetInlineEnd: 0 }}
        />
      )}
    </Pressable>
  );
}
