import { Stack } from 'expo-router';
import { CalendarClock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function CustomerAppointmentsScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ headerShown: true, title: t('nav.appointments') }} />
      <PlaceholderScreen icon={CalendarClock} title={t('nav.appointments')} />
    </>
  );
}
