import { SearchIcon } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function SearchScreen() {
  const { t } = useTranslation();
  return <PlaceholderScreen icon={SearchIcon} title={t('nav.search')} />;
}
