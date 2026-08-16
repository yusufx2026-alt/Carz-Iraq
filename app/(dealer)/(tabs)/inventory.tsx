import { Warehouse } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function DealerInventoryScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen
      icon={Warehouse}
      title={t('nav.inventory')}
      description="Add and manage your showroom's vehicle listings here in a later phase."
    />
  );
}
