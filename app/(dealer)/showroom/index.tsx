import { Stack } from 'expo-router';
import { Store } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function DealerShowroomScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('nav.showroom') }} />
      <PlaceholderScreen
        icon={Store}
        title={t('nav.showroom')}
        description="Showroom profile, branches, and staff management will be built in a later phase."
      />
    </>
  );
}
