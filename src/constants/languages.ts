export const SUPPORTED_LANGUAGES = ['en', 'ar'] as const;
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

interface LanguageMeta {
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

/**
 * Adding a language (e.g. Kurdish Sorani, "ckb") is meant to be: add it to
 * SUPPORTED_LANGUAGES, add its entry here, add src/i18n/ckb/common.ts. Nothing
 * else in the app should need to change -- screens only ever go through
 * useTranslation()/t(), never a hardcoded language check.
 */
export const LANGUAGE_META: Record<LanguageCode, LanguageMeta> = {
  en: { nativeName: 'English', dir: 'ltr' },
  ar: { nativeName: 'العربية', dir: 'rtl' },
};
