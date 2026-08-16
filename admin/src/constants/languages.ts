export const SUPPORTED_LANGUAGES = ['en', 'ar'] as const;
export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number];

export const DEFAULT_LANGUAGE: LanguageCode = 'en';

interface LanguageMeta {
  nativeName: string;
  dir: 'ltr' | 'rtl';
}

export const LANGUAGE_META: Record<LanguageCode, LanguageMeta> = {
  en: { nativeName: 'English', dir: 'ltr' },
  ar: { nativeName: 'العربية', dir: 'rtl' },
};
