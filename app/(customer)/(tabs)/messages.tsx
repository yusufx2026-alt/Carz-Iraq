import { MessageCircle } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function CustomerMessagesScreen() {
  const { t } = useTranslation();
  return (
    <PlaceholderScreen
      icon={MessageCircle}
      title={t('nav.messages')}
      description={t('emptyStates.messages.description')}
    />
  );
}
