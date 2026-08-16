import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import type { LanguageCode } from '@/constants/languages';
import { syncDocumentDirection } from '@/i18n/rtl';

/** Keeps document.dir/lang in sync with i18next's current language, including the initial detected language on first mount. */
export function useLocaleSync() {
  const { i18n } = useTranslation();

  useEffect(() => {
    syncDocumentDirection(i18n.language as LanguageCode);
  }, [i18n.language]);
}
