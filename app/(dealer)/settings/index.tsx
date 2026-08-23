import { router, Stack } from 'expo-router';
import { Bell, CreditCard, Lock, User, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AppPreferences } from '@/components/common/app-preferences';
import { Screen } from '@/components/common/screen';
import { DisclosureChevron } from '@/components/ui/disclosure-chevron';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';

function SettingsRow({
  icon: Icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  const mutedColor = useThemeColor('mutedForeground');

  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center justify-between py-4"
      accessibilityRole="button"
    >
      <View className="flex-row items-center gap-3">
        <Icon size={20} color={mutedColor} />
        <Text>{label}</Text>
      </View>
      <DisclosureChevron size={18} color={mutedColor} />
    </Pressable>
  );
}

export default function DealerSettingsScreen() {
  const { t } = useTranslation();

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('settings.title') }} />

      <View className="gap-1">
        <Text variant="caption" className="pb-1 pt-3 text-muted-foreground">
          {t('settings.account')}
        </Text>
        <SettingsRow
          icon={User}
          label={t('settings.editProfile')}
          onPress={() => router.push('/(dealer)/settings/edit-profile' as any)}
        />
        <Separator />
        <SettingsRow
          icon={CreditCard}
          label={t('dealerBilling.subscriptionTitle')}
          onPress={() => router.push('/(dealer)/settings/subscription' as any)}
        />
        <Separator />
        <SettingsRow
          icon={Bell}
          label={t('settings.notifications')}
          onPress={() => router.push('/(dealer)/settings/notifications' as any)}
        />
        <Separator />
        <SettingsRow
          icon={Lock}
          label={t('settings.security')}
          onPress={() => router.push('/(dealer)/settings/security' as any)}
        />
      </View>

      <View className="gap-4 pt-6">
        <Text variant="caption" className="text-muted-foreground">
          {t('settings.preferences')}
        </Text>
        <AppPreferences />
      </View>

      <Separator className="mt-6" />
      <Text variant="caption" className="py-4">
        {t('app.name')} v1.0.0
      </Text>
    </Screen>
  );
}
