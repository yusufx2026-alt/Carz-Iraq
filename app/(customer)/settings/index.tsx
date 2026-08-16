import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AppPreferences } from '@/components/common/app-preferences';
import { Screen } from '@/components/common/screen';
import { Select } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { SUPPORTED_CURRENCIES } from '@/constants/currency';

export default function CustomerSettingsScreen() {
  const { t } = useTranslation();

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('settings.title') }} />

      <View className="gap-6 py-4">
        <AppPreferences />

        <Select
          label={t('settings.currency')}
          value="IQD"
          onChange={() => {}}
          sheetTitle={t('settings.currency')}
          options={SUPPORTED_CURRENCIES.map((code) => ({ value: code, label: code }))}
        />

        <Separator />
        <Text variant="caption">{t('app.name')} v1.0.0</Text>
      </View>
    </Screen>
  );
}
