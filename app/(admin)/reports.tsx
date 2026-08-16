import { Stack } from 'expo-router';
import { Flag } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function AdminReportsScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t('nav.reports') }} />
      <PlaceholderScreen
        icon={Flag}
        title={t('nav.reports')}
        description="Report triage and resolution will be built in a later phase."
      />
    </>
  );
}
