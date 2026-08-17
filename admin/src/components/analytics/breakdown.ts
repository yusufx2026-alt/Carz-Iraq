import type { TFunction } from 'i18next';

/**
 * Turns an enum/category breakdown (`{ PENDING: 3, APPROVED: 1 }`) into
 * chart data with translated labels. Falls back to the raw key when no
 * translation exists (the two-arg t(key, defaultValue) form already used
 * throughout this app for dynamically-templated keys), so an untranslated
 * category degrades to its raw value instead of a missing-key warning.
 */
export function breakdownToChartData(
  record: Record<string, number>,
  t: TFunction,
  translationPrefix: string,
): { label: string; value: number }[] {
  return Object.entries(record).map(([key, value]) => ({
    label: t(`${translationPrefix}.${key}`, key),
    value,
  }));
}
