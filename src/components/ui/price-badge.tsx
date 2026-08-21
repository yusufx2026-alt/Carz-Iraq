import type { CurrencyCode } from '@/constants/currency';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency } from '@/utils/currency';

import { Badge, type BadgeProps } from './badge';

export interface PriceBadgeProps {
  amount: number;
  currency: CurrencyCode;
  variant?: BadgeProps['variant'];
  className?: string;
}

/** Wraps formatCurrency() in a Badge -- the one place every price-as-a-badge call site (car cards, request cards, dealer responses) should go through instead of each hand-formatting its own. */
export function PriceBadge({
  amount,
  currency,
  variant = 'secondary',
  className,
}: PriceBadgeProps) {
  const language = useLocaleStore((state) => state.language);
  return (
    <Badge
      variant={variant}
      label={formatCurrency(amount, currency, language)}
      className={className}
    />
  );
}
