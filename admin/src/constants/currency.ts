export const SUPPORTED_CURRENCIES = ['IQD', 'USD'] as const;
export type CurrencyCode = (typeof SUPPORTED_CURRENCIES)[number];

export const DEFAULT_CURRENCY: CurrencyCode = 'IQD';

/** Decimal digits each currency is displayed with. IQD is conventionally shown as whole dinars. */
export const CURRENCY_DECIMALS: Record<CurrencyCode, number> = {
  IQD: 0,
  USD: 2,
};
