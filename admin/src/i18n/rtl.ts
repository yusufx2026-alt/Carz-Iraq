import { LANGUAGE_META, type LanguageCode } from '@/constants/languages';

/**
 * Unlike the mobile app (which needs I18nManager.forceRTL + a full app
 * reload -- RN's Yoga layout engine can't re-flow a mounted tree from LTR
 * to RTL), a DOM renderer can flip direction live: the browser re-applies
 * every CSS logical property (margin/padding-inline-start, text-align:
 * start, ...) the moment `dir` changes on the root element. No reload
 * needed.
 */
export function syncDocumentDirection(language: LanguageCode): void {
  const { dir } = LANGUAGE_META[language];
  document.documentElement.dir = dir;
  document.documentElement.lang = language;
}
