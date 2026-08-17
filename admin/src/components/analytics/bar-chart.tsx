import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/cn';

import { ChartEmptyState } from './chart-empty-state';

export interface BarChartDatum {
  label: string;
  value: number;
}

export interface BarChartProps {
  data: BarChartDatum[];
  ariaLabel: string;
  emptyMessage: string;
  formatValue?: (value: number) => string;
  className?: string;
}

const BAR_COLORS = [
  'bg-primary',
  'bg-info',
  'bg-success',
  'bg-warning',
  'bg-destructive',
  'bg-accent-foreground',
  'bg-muted-foreground',
];

/**
 * Horizontal bars -- reads naturally at any label length and mirrors for
 * RTL for free (a width-constrained block child hugs the inline-start edge,
 * which `dir` already controls, no transform needed).
 */
export function BarChart({ data, ariaLabel, emptyMessage, formatValue, className }: BarChartProps) {
  const { i18n } = useTranslation();
  const isRtl = i18n.dir() === 'rtl';
  const total = data.reduce((sum, d) => sum + d.value, 0);

  if (data.length === 0 || total === 0) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  const max = Math.max(...data.map((d) => d.value), 1);
  const format = formatValue ?? ((v: number) => v.toLocaleString());

  return (
    <ul className={cn('flex flex-col gap-2.5', className)} aria-label={ariaLabel}>
      {data.map((d, index) => (
        <li key={d.label} className="flex flex-col gap-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate text-foreground">{d.label}</span>
            <span className="shrink-0 font-medium text-muted-foreground">{format(d.value)}</span>
          </div>
          <div
            className="h-2 w-full overflow-hidden rounded-full bg-muted"
            dir={isRtl ? 'rtl' : 'ltr'}
          >
            <div
              className={cn('h-full rounded-full', BAR_COLORS[index % BAR_COLORS.length])}
              style={{ width: `${(d.value / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
