import { router } from 'expo-router';
import { Car } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useOnboardingStore } from '@/stores/onboardingStore';

/** Shown once per install (see onboardingStore.ts) before the first login/register screen. */
export default function WelcomeScreen() {
  const { t } = useTranslation();
  const primary = useThemeColor('primary');
  const setSeenWelcome = useOnboardingStore((state) => state.setSeenWelcome);

  useEffect(() => {
    setSeenWelcome();
  }, [setSeenWelcome]);

  return (
    <Screen className="items-center justify-center gap-10">
      <View className="items-center gap-4">
        <View className="items-center justify-center">
          <View className="absolute h-28 w-28 rounded-full bg-primary/10" />
          <Car size={64} color={primary} />
        </View>
        <View className="gap-1">
          <Text variant="title" className="text-center">
            {t('app.name')}
          </Text>
          <Text variant="caption" className="text-center">
            {t('app.tagline')}
          </Text>
        </View>
        <Text className="text-center">{t('auth.welcome.subtitle')}</Text>
      </View>

      <View className="w-full gap-3">
        <Button
          variant="gradient"
          label={t('auth.welcome.getStarted')}
          onPress={() => router.push('/(auth)/register')}
        />
        <Button
          label={t('auth.welcome.login')}
          variant="outline"
          onPress={() => router.push('/(auth)/login')}
        />
      </View>
    </Screen>
  );
}
