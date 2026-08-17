import { Minus, TrendingDown, TrendingUp } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/cn';

export interface TrendIndicatorProps {
  value: number;
  /** Absent, null, or <= 0 means "no valid comparison" -- renders nothing (Prompt 24 §32: never a fabricated percentage). */
  previousValue?: number | null;
}

export function TrendIndicator({ value, previousValue }: TrendIndicatorProps) {
  const { t } = useTranslation();

  if (previousValue === undefined || previousValue === null || previousValue <= 0) {
    return null;
  }

  const changePct = Math.round(((value - previousValue) / previousValue) * 1000) / 10;

  if (changePct === 0) {
    return (
      <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-muted-foreground">
        <Minus className="h-3 w-3" aria-hidden="true" />
        {t('analytics.trend.unchanged')}
      </span>
    );
  }

  const isUp = changePct > 0;
  const Icon = isUp ? TrendingUp : TrendingDown;
  const label = isUp
    ? t('analytics.trend.up', { pct: Math.abs(changePct) })
    : t('analytics.trend.down', { pct: Math.abs(changePct) });

  return (
    <span
      className={cn(
        'mt-1 inline-flex items-center gap-1 text-xs font-medium',
        isUp ? 'text-success' : 'text-destructive',
      )}
    >
      <Icon className="h-3 w-3" aria-hidden="true" />
      {label}
    </span>
  );
}
