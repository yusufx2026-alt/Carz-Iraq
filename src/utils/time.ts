import type { LanguageCode } from '@/constants/languages';

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 60 * 60 * 24 * 365],
  ['month', 60 * 60 * 24 * 30],
  ['day', 60 * 60 * 24],
  ['hour', 60 * 60],
  ['minute', 60],
];

/** "Requested 2 hours ago"-style relative timestamps (§20's own worked example). Falls back to "just now" under a minute. */
export function formatRelativeTime(iso: string, locale: LanguageCode = 'en'): string {
  const seconds = (Date.now() - new Date(iso).getTime()) / 1000;
  const intlLocale = locale === 'ar' ? 'ar-IQ' : 'en-US';
  const formatter = new Intl.RelativeTimeFormat(intlLocale, { numeric: 'auto' });

  for (const [unit, unitSeconds] of UNITS) {
    const value = Math.floor(seconds / unitSeconds);
    if (value >= 1) return formatter.format(-value, unit);
  }
  return formatter.format(0, 'minute');
}
