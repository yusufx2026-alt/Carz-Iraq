import { CURRENCY_DECIMALS, type CurrencyCode } from '@/constants/currency';
import type { LanguageCode } from '@/constants/languages';

/**
 * Formats a numeric monetary value for display. The database only ever
 * stores plain numeric amounts (see cars.price_amount); formatting happens
 * exclusively here, at the presentation layer. Same helper as the mobile
 * app's src/utils/currency.ts.
 *
 * numberingSystem is pinned to Western ("latn") digits even in Arabic --
 * Iraqi commerce overwhelmingly uses Western digits for prices, and mixing
 * in Eastern Arabic numerals (٠١٢٣) would make prices harder to scan, not
 * more localized.
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  locale: LanguageCode = 'en',
): string {
  const intlLocale = locale === 'ar' ? 'ar-IQ' : 'en-US';
  const decimals = CURRENCY_DECIMALS[currency];

  return new Intl.NumberFormat(intlLocale, {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    numberingSystem: 'latn',
  }).format(amount);
}

export function formatNumber(value: number, locale: LanguageCode = 'en'): string {
  const intlLocale = locale === 'ar' ? 'ar-IQ' : 'en-US';
  return new Intl.NumberFormat(intlLocale, { numberingSystem: 'latn' }).format(value);
}
