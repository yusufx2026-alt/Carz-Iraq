import { router } from 'expo-router';
import { ChevronRight, LogOut, Settings, Store, Tag } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AccountHeader } from '@/components/common/account-header';
import { Screen } from '@/components/common/screen';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import { useLogoutConfirm } from '@/features/auth/useLogoutConfirm';
import { useThemeColor } from '@/hooks/useThemeColor';

export default function DealerProfileScreen() {
  const { t } = useTranslation();
  const { profile, email } = useAuth();
  const { confirmLogout } = useLogoutConfirm();
  const mutedColor = useThemeColor('mutedForeground');
  const destructive = useThemeColor('destructive');

  return (
    <Screen edges={['top']}>
      <AccountHeader avatarUrl={profile?.avatar_url} name={profile?.full_name} subtitle={email} />

      <Separator className="mb-2" />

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
        onPress={confirmLogout}
        className="flex-row items-center gap-3 py-4"
        accessibilityRole="button"
      >
        <LogOut size={20} color={destructive} />
        <Text className="text-destructive">{t('auth.logout')}</Text>
      </Pressable>
    </Screen>
  );
}
