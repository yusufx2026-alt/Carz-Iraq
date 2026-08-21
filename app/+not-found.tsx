import { router } from 'expo-router';
import { SearchX } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/common/screen';
import { EmptyState } from '@/components/ui/empty-state';

export default function NotFoundScreen() {
  const { t } = useTranslation();

  return (
    <Screen>
      <EmptyState
        icon={SearchX}
        title={t('notFound.title')}
        description={t('notFound.description')}
        actionLabel={t('notFound.goHome')}
        onAction={() => router.replace('/')}
      />
    </Screen>
  );
}
