import { router, Stack } from 'expo-router';
import { Bell, Info, Lock, User, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { AppPreferences } from '@/components/common/app-preferences';
import { Screen } from '@/components/common/screen';
import { Card } from '@/components/ui/card';
import { DisclosureChevron } from '@/components/ui/disclosure-chevron';
import { Select } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { SUPPORTED_CURRENCIES } from '@/constants/currency';
import { useAuth } from '@/features/auth/useAuth';
import { useUpdateProfile } from '@/features/auth/useProfile';
import { useThemeColor } from '@/hooks/useThemeColor';
import { toAppError } from '@/utils/errors';

function SettingsRow({
  icon: Icon,
  label,
  onPress,
  last = false,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  last?: boolean;
}) {
  const mutedColor = useThemeColor('mutedForeground');
  const primaryColor = useThemeColor('primary');

  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center justify-between py-3.5 ${
        last ? '' : 'border-b border-border'
      }`}
      accessibilityRole="button"
    >
      <View className="flex-row items-center gap-3">
        <View className="h-9 w-9 items-center justify-center rounded-full bg-primary/10">
          <Icon size={17} color={primaryColor} />
        </View>
        <Text className="font-medium">{label}</Text>
      </View>
      <DisclosureChevron size={18} color={mutedColor} />
    </Pressable>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text variant="caption" className="px-1 pb-2 font-bold uppercase tracking-wide text-muted-foreground">
      {children}
    </Text>
  );
}

export default function CustomerSettingsScreen() {
  const { t } = useTranslation();
  const { profile, userId } = useAuth();
  const updateProfileMutation = useUpdateProfile(userId);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('settings.title') }} />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="gap-6 pb-10 pt-2">
        <View>
          <SectionLabel>{t('settings.account')}</SectionLabel>
          <Card className="p-4">
            <SettingsRow
              icon={User}
              label={t('settings.editProfile')}
              onPress={() => router.push('/(customer)/settings/edit-profile' as any)}
            />
            <SettingsRow
              icon={Bell}
              label={t('settings.notifications')}
              onPress={() => router.push('/(customer)/settings/notifications' as any)}
            />
            <SettingsRow
              icon={Lock}
              label={t('settings.security')}
              onPress={() => router.push('/(customer)/settings/security' as any)}
              last
            />
          </Card>
        </View>

        <View>
          <SectionLabel>{t('settings.preferences')}</SectionLabel>
          <Card className="gap-5">
            <AppPreferences />
            <Select
              label={t('settings.currency')}
              value={profile?.preferred_currency ?? 'IQD'}
              onChange={(value) => {
                if (!userId) return;
                updateProfileMutation.mutate(
                  { preferred_currency: value },
                  { onError: (error) => toast.error(t('errors.title'), toAppError(error).message) },
                );
              }}
              sheetTitle={t('settings.currency')}
              options={SUPPORTED_CURRENCIES.map((code) => ({ value: code, label: code }))}
            />
          </Card>
        </View>

        <View>
          <SectionLabel>{t('settings.about')}</SectionLabel>
          <Card className="p-4">
            <SettingsRow
              icon={Info}
              label={t('settings.about')}
              onPress={() => router.push('/(customer)/settings/about' as any)}
              last
            />
          </Card>
        </View>
      </ScrollView>
    </Screen>
  );
}
