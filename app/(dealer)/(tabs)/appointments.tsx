import { CalendarClock } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function DealerAppointmentsScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen icon={CalendarClock} title={t('nav.appointments')} />;
}
