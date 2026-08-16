import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppPreferences } from '@/components/common/app-preferences';
import { Screen } from '@/components/common/screen';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';

export default function AdminSettingsScreen() {
  const { t } = useTranslation();

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ title: t('settings.title') }} />

      <View className="gap-6 py-4">
        <AppPreferences />
        <Separator />
        <Text variant="caption">
          Platform-wide settings (brands/models catalog, subscription plans) will be managed from
          the Electron admin app in a later phase.
        </Text>
      </View>
    </Screen>
  );
}
