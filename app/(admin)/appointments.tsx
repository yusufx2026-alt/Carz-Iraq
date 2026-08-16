import { Stack } from 'expo-router';
import { CalendarClock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function AdminAppointmentsScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t('nav.appointments') }} />
      <PlaceholderScreen
        icon={CalendarClock}
        title={t('nav.appointments')}
        description="Platform-wide appointment oversight will be built in a later phase."
      />
    </>
  );
}
