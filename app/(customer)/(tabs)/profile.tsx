import { router } from 'expo-router';
import {
  Bell,
  FileText,
  LogOut,
  Settings,
  User,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { AccountHeader } from '@/components/common/account-header';
import { AppPreferences } from '@/components/common/app-preferences';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ConfirmationDialog } from '@/components/ui/confirmation-dialog';
import { DisclosureChevron } from '@/components/ui/disclosure-chevron';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import { useLogoutConfirm } from '@/features/auth/useLogoutConfirm';
import { useUnreadNotificationCount } from '@/features/notifications/useNotifications';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getAvatarUrl } from '@/lib/storage';

export default function CustomerProfileScreen() {
  const { t } = useTranslation();
  const { profile, email, userId } = useAuth();
  const { visible, requestLogout, cancelLogout, confirmLogout, isLoggingOut } = useLogoutConfirm();
  const { data: unreadCount = 0 } = useUnreadNotificationCount(userId);
  const mutedColor = useThemeColor('mutedForeground');
  const destructive = useThemeColor('destructive');

  return (
    <Screen edges={['top']}>
      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 pb-10"
        showsVerticalScrollIndicator={false}
      >
        <Card className="rounded-3xl bg-card/60 px-4 py-0">
          <AccountHeader
            avatarUrl={getAvatarUrl(profile?.avatar_url)}
            name={profile?.full_name}
            subtitle={email}
            onPress={() => router.push('/(customer)/settings/edit-profile' as any)}
          />
        </Card>

        {/* Settings & Preferences */}
        <Card className="px-4 py-1">
          {/* Personal Information */}
          <Pressable
            onPress={() => router.push('/(customer)/settings/edit-profile' as any)}
            className="flex-row items-center justify-between py-4"
            accessibilityRole="button"
          >
            <View className="flex-row items-center gap-3">
              <User size={20} color={mutedColor} />
              <Text>{t('profile.personalInfo')}</Text>
            </View>
            <DisclosureChevron size={18} color={mutedColor} />
          </Pressable>

          <Separator />

          {/* My Requests */}
          <Pressable
            onPress={() => router.push('/(customer)/(tabs)/requests')}
            className="flex-row items-center justify-between py-4"
            accessibilityRole="button"
          >
            <View className="flex-row items-center gap-3">
              <FileText size={20} color={mutedColor} />
              <Text>{t('profile.myRequests')}</Text>
            </View>
            <DisclosureChevron size={18} color={mutedColor} />
          </Pressable>

          <Separator />

          {/* Notifications */}
          <Pressable
            onPress={() => router.push('/(customer)/notifications' as any)}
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
              <DisclosureChevron size={18} color={mutedColor} />
            </View>
          </Pressable>

          <Separator />

          {/* Settings */}
          <Pressable
            onPress={() => router.push('/(customer)/settings' as any)}
            className="flex-row items-center justify-between py-4"
            accessibilityRole="button"
          >
            <View className="flex-row items-center gap-3">
              <Settings size={20} color={mutedColor} />
              <Text>{t('settings.title')}</Text>
            </View>
            <DisclosureChevron size={18} color={mutedColor} />
          </Pressable>
        </Card>

        {/* App Preferences */}
        <AppPreferences />

        <Separator className="my-2" />

        {/* Sign Out */}
        {userId ? (
          <View className="px-4">
            <Pressable
              onPress={requestLogout}
              className="flex-row items-center gap-3 py-4"
              accessibilityRole="button"
            >
              <LogOut size={20} color={destructive} />
              <Text className="text-destructive">{t('auth.logout')}</Text>
            </Pressable>
          </View>
        ) : null}

        <Text className="text-center text-xs text-muted-foreground/60 pt-4">
          Carz Iraq v1.0.0
        </Text>
      </ScrollView>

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
}
