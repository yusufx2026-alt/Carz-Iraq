import { Stack } from 'expo-router';
import { Users } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';

import { PlaceholderScreen } from '@/components/common/placeholder-screen';

export default function AdminUsersScreen() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ title: t('nav.users') }} />
      <PlaceholderScreen
        icon={Users}
        title={t('nav.users')}
        description="User management (search, status, role changes) will be built in a later phase."
      />
    </>
  );
}
