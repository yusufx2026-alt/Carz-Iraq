import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import { useLogout } from './useLogout';

/** Shared "are you sure?" confirmation used by every role's profile screen before signing out. */
export function useLogoutConfirm() {
  const { t } = useTranslation();
  const logout = useLogout();

  const confirmLogout = () => {
    Alert.alert(t('auth.logout'), t('auth.logoutConfirm'), [
      { text: t('common.cancel'), style: 'cancel' },
      { text: t('auth.logout'), style: 'destructive', onPress: () => logout.mutate() },
    ]);
  };

  return { confirmLogout, isLoggingOut: logout.isPending };
}
