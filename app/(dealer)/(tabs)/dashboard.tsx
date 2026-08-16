import { LayoutGrid } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function DealerDashboardScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen icon={LayoutGrid} title={t('nav.dashboard')} />;
}
