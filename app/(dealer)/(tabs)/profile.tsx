<<<<<<< HEAD
import { Redirect } from 'expo-router';

export default function DealerProfileTabScreen() {
  return <Redirect href="/(dealer)/(tabs)/more" />;
=======
import { router } from 'expo-router';
import { Bell, Briefcase, ChevronRight, LogOut, Settings, Store, Tag } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AccountHeader } from '@/components/common/account-header';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import { useLogoutConfirm } from '@/features/auth/useLogoutConfirm';
import { useUnreadNotificationCount } from '@/features/notifications/useNotifications';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getAvatarUrl } from '@/lib/storage';

export default function DealerProfileScreen() {
  const { t } = useTranslation();
  const { profile, email, userId } = useAuth();
  const { visible, requestLogout, cancelLogout, confirmLogout, isLoggingOut } = useLogoutConfirm();
  const { data: unreadCount = 0 } = useUnreadNotificationCount(userId);
  const mutedColor = useThemeColor('mutedForeground');
  const destructive = useThemeColor('destructive');

  return (
    <Screen edges={['top']}>
      <AccountHeader
        avatarUrl={getAvatarUrl(profile?.avatar_url)}
        name={profile?.full_name}
        subtitle={email}
        onPress={() => router.push('/(dealer)/settings/edit-profile')}
      />

      <Separator className="mb-2" />

      <Pressable
        onPress={() => router.push('/(dealer)/dealer-info')}
        className="flex-row items-center justify-between py-4"
        accessibilityRole="button"
      >
        <View className="flex-row items-center gap-3">
          <Briefcase size={20} color={mutedColor} />
          <Text>{t('dealerInfo.title')}</Text>
        </View>
        <ChevronRight size={18} color={mutedColor} />
      </Pressable>

      <Separator />

      <Pressable
        onPress={() => router.push('/(dealer)/showroom')}
        className="flex-row items-center justify-between py-4"
        accessibilityRole="button"
      >
        <View className="flex-row items-center gap-3">
          <Store size={20} color={mutedColor} />
          <Text>{t('nav.showroom')}</Text>
        </View>
        <ChevronRight size={18} color={mutedColor} />
      </Pressable>

      <Separator />

      <Pressable
        onPress={() => router.push('/(dealer)/car-requests')}
        className="flex-row items-center justify-between py-4"
        accessibilityRole="button"
      >
        <View className="flex-row items-center gap-3">
          <Tag size={20} color={mutedColor} />
          <Text>{t('carRequest.dealerCenter.title')}</Text>
        </View>
        <ChevronRight size={18} color={mutedColor} />
      </Pressable>

      <Separator />

      <Pressable
        onPress={() => router.push('/(dealer)/notifications')}
        className="flex-row items-center justify-between py-4"
        accessibilityRole="button"
      >
        <View className="flex-row items-center gap-3">
          <Bell size={20} color={mutedColor} />
          <Text>{t('notifications.title')}</Text>
        </View>
        <View className="flex-row items-center gap-2">
          {unreadCount > 0 && (
            <Badge label={unreadCount > 9 ? '9+' : String(unreadCount)} variant="destructive" />
          )}
          <ChevronRight size={18} color={mutedColor} />
        </View>
      </Pressable>

      <Separator />

      <Pressable
        onPress={() => router.push('/(dealer)/settings')}
        className="flex-row items-center justify-between py-4"
        accessibilityRole="button"
      >
        <View className="flex-row items-center gap-3">
          <Settings size={20} color={mutedColor} />
          <Text>{t('settings.title')}</Text>
        </View>
        <ChevronRight size={18} color={mutedColor} />
      </Pressable>

      <Separator />

      <Pressable
        onPress={requestLogout}
        className="flex-row items-center gap-3 py-4"
        accessibilityRole="button"
      >
        <LogOut size={20} color={destructive} />
        <Text className="text-destructive">{t('auth.logout')}</Text>
      </Pressable>

      <ConfirmationDialog
        visible={visible}
        onClose={cancelLogout}
        onConfirm={confirmLogout}
        title={t('auth.logout')}
        description={t('auth.logoutConfirm')}
        confirmLabel={t('auth.logout')}
        destructive
        loading={isLoggingOut}
      />
    </Screen>
  );
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
}
