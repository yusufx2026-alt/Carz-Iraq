import { router, Stack } from 'expo-router';
import { Bell, ChevronRight, Info, Lock, Mail, User, type LucideIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { AppPreferences } from '@/components/common/app-preferences';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { SUPPORTED_CURRENCIES } from '@/constants/currency';
import { useAuth } from '@/features/auth/useAuth';
import { useUpdateProfile } from '@/features/auth/useProfile';
import { useMyPendingStaffInvites } from '@/features/showrooms/useShowroomStaff';
import { useThemeColor } from '@/hooks/useThemeColor';
import { toAppError } from '@/utils/errors';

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
      <ChevronRight size={18} color={mutedColor} />
    </Pressable>
  );
}

export default function CustomerSettingsScreen() {
  const { t } = useTranslation();
  const { profile, userId } = useAuth();
  const updateProfileMutation = useUpdateProfile(userId);
  const pendingInvitesQuery = useMyPendingStaffInvites(userId);
  const pendingInviteCount = pendingInvitesQuery.data?.length ?? 0;
  const mutedColor = useThemeColor('mutedForeground');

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
          onPress={() => router.push('/(customer)/settings/edit-profile')}
        />
        <Separator />
        {pendingInviteCount > 0 && (
          <>
            <Pressable
              onPress={() => router.push('/(customer)/settings/staff-invitations')}
              className="flex-row items-center justify-between py-4"
              accessibilityRole="button"
            >
              <View className="flex-row items-center gap-3">
                <Mail size={20} color={mutedColor} />
                <Text>{t('dealerShowroom.myInvitations')}</Text>
              </View>
              <View className="flex-row items-center gap-2">
                <Badge label={String(pendingInviteCount)} />
                <ChevronRight size={18} color={mutedColor} />
              </View>
            </Pressable>
            <Separator />
          </>
        )}
        <SettingsRow
          icon={Bell}
          label={t('settings.notifications')}
          onPress={() => router.push('/(customer)/settings/notifications')}
        />
        <Separator />
        <SettingsRow
          icon={Lock}
          label={t('settings.security')}
          onPress={() => router.push('/(customer)/settings/security')}
        />
      </View>

      <View className="gap-4 pt-6">
        <Text variant="caption" className="text-muted-foreground">
          {t('settings.preferences')}
        </Text>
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
      </View>

      <Separator className="mt-6" />
      <SettingsRow
        icon={Info}
        label={t('settings.about')}
        onPress={() => router.push('/(customer)/settings/about')}
      />
    </Screen>
  );
}
