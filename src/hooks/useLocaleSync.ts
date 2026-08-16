import { useEffect } from 'react';

import { i18n } from '@/i18n';
import { syncRtlDirection } from '@/i18n/rtl';
import { useLocaleStore } from '@/stores/localeStore';

/**
 * Mounted once in the root layout. Waits for the persisted language
 * preference to hydrate from disk, then reconciles both i18next's active
 * language and native RTL/LTR against it -- covering the case where the
 * user previously chose Arabic, the OS boots the JS runtime in its default
 * LTR state, and I18nManager needs to be corrected before anything settles.
 */
export function useLocaleSync() {
  useEffect(() => {
    const applyPersistedLanguage = () => {
      const language = useLocaleStore.getState().language;
      if (i18n.language !== language) {
        void i18n.changeLanguage(language);
      }
      void syncRtlDirection(language);
    };

    if (useLocaleStore.persist.hasHydrated()) {
      applyPersistedLanguage();
      return;
    }

    const unsubscribe = useLocaleStore.persist.onFinishHydration(() => {
      applyPersistedLanguage();
      unsubscribe();
    });
    return unsubscribe;
  }, []);
}
