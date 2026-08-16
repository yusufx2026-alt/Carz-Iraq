import * as Localization from 'expo-localization';
import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';

import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES, type LanguageCode } from '@/constants/languages';

import ar from './ar/common';
import en from './en/common';

const resources = {
  en: { common: en },
  ar: { common: ar },
};

function detectDeviceLanguage(): LanguageCode {
  const deviceCode = Localization.getLocales()[0]?.languageCode;
  return (SUPPORTED_LANGUAGES as readonly string[]).includes(deviceCode ?? '')
    ? (deviceCode as LanguageCode)
    : DEFAULT_LANGUAGE;
}

// Initialized synchronously with the device's best-guess language so the
// first render has real strings, not a flash of translation keys. Once the
// persisted locale preference (src/stores/localeStore.ts) hydrates from
// disk, useLocaleSync() corrects this if the user had previously chosen
// something different.
void i18next.use(initReactI18next).init({
  resources,
  lng: detectDeviceLanguage(),
  fallbackLng: DEFAULT_LANGUAGE,
  defaultNS: 'common',
  ns: ['common'],
  interpolation: { escapeValue: false },
  returnNull: false,
});

export { i18next as i18n };
