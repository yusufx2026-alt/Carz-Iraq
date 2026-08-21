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

/** "Aug 20, 2026" -- an absolute date, for anything a relative time would be ambiguous for (e.g. an appointment days out). Western digits pinned, same reasoning as formatCurrency. */
export function formatDate(iso: string, locale: LanguageCode = 'en'): string {
  const intlLocale = locale === 'ar' ? 'ar-IQ' : 'en-US';
  return new Intl.DateTimeFormat(intlLocale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    numberingSystem: 'latn',
  }).format(new Date(iso));
}

/** "Aug 20, 2026, 3:00 PM" -- an absolute date + time. */
export function formatDateTime(iso: string, locale: LanguageCode = 'en'): string {
  const intlLocale = locale === 'ar' ? 'ar-IQ' : 'en-US';
  return new Intl.DateTimeFormat(intlLocale, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    numberingSystem: 'latn',
  }).format(new Date(iso));
}

/** "3:00 PM" -- time only, for a slot picker where the date is already shown separately. */
export function formatTime(iso: string, locale: LanguageCode = 'en'): string {
  const intlLocale = locale === 'ar' ? 'ar-IQ' : 'en-US';
  return new Intl.DateTimeFormat(intlLocale, {
    hour: 'numeric',
    minute: '2-digit',
    numberingSystem: 'latn',
  }).format(new Date(iso));
}

/** "Wed" + "20" -- a compact weekday/day-of-month pair for a horizontal date-chip picker (appointment booking). */
export function formatDayChip(
  date: Date,
  locale: LanguageCode = 'en',
): { weekday: string; day: string } {
  const intlLocale = locale === 'ar' ? 'ar-IQ' : 'en-US';
  return {
    weekday: new Intl.DateTimeFormat(intlLocale, { weekday: 'short' }).format(date),
    day: new Intl.DateTimeFormat(intlLocale, { day: 'numeric', numberingSystem: 'latn' }).format(
      date,
    ),
  };
}

/** "2026-08-20" in the device's local calendar day, not UTC -- Date#toISOString() would shift near midnight. Matches the "date" SQL param get_appointment_availability() expects. */
export function toLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
