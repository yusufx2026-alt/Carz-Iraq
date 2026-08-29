export const SUPPORTED_LANGUAGES = ['en', 'ar'] as const;
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

interface LanguageMeta {
  nativeName: string;
  englishName: string;
  dir: 'ltr' | 'rtl';
}

/**
 * Supported Languages configuration for Carz Iraq:
 * - English (en, LTR)
 * - Arabic (ar, RTL)
 */
export const LANGUAGE_META: Record<LanguageCode, LanguageMeta> = {
  en: { nativeName: 'English', englishName: 'English', dir: 'ltr' },
  ar: { nativeName: 'العربية', englishName: 'Arabic', dir: 'rtl' },
};
