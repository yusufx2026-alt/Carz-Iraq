import Constants from 'expo-constants';
import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Text } from '@/components/ui/text';

export default function AboutScreen() {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? '1.0.0';

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('about.title') }} />
      <View className="items-center gap-2 py-10">
        <Text variant="title">{t('app.name')}</Text>
        <Text variant="caption">{t('app.tagline')}</Text>
        <Text variant="caption" className="mt-4">
          {t('about.version')} {version}
        </Text>
      </View>
    </Screen>
  );
}
