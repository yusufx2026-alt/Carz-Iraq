import { Stack } from 'expo-router';
import { Car } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function AdminCarsScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t('nav.cars') }} />
      <PlaceholderScreen
        icon={Car}
        title={t('nav.cars')}
        description="Listing moderation (approve/reject pending reviews) will be built in a later phase."
      />
    </>
  );
}
