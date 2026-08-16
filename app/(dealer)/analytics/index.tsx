import { Stack } from 'expo-router';
import { ChartColumn } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function DealerAnalyticsScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('nav.analytics') }} />
      <PlaceholderScreen icon={ChartColumn} title={t('nav.analytics')} />
    </>
  );
}
