import { useState } from 'react';

import { useLogout } from './useLogout';

/** Shared "are you sure?" confirmation used by every role's profile screen before signing out -- drives a ConfirmationDialog rather than Alert.alert(), so it's themeable/RTL-correct like the rest of the app. */
export function useLogoutConfirm() {
  const [visible, setVisible] = useState(false);
  const logout = useLogout();

  return {
    visible,
    requestLogout: () => setVisible(true),
    cancelLogout: () => setVisible(false),
    confirmLogout: () => {
      setVisible(false);
      logout.mutate();
    },
    isLoggingOut: logout.isPending,
  };
}
