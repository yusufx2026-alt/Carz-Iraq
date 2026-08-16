import { Stack } from 'expo-router';
import { Building2 } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function AdminDealersScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t('nav.dealers') }} />
      <PlaceholderScreen
        icon={Building2}
        title={t('nav.dealers')}
        description="Dealer verification review will be built in a later phase."
      />
    </>
  );
}
