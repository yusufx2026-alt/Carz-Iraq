import { Stack } from 'expo-router';
import { GitCompare } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function CompareScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('nav.compare') }} />
      <PlaceholderScreen icon={GitCompare} title={t('nav.compare')} />
    </>
  );
}
