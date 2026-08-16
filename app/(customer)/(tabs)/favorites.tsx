import { Heart } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function FavoritesScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen
      icon={Heart}
      title={t('nav.favorites')}
      description={t('emptyStates.favorites.description')}
    />
  );
}
