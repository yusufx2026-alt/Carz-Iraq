import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/cn';

import { ChartEmptyState } from './chart-empty-state';

export interface LineChartPoint {
  day: string;
  count: number;
}

export interface LineChartProps {
  data: LineChartPoint[];
  ariaLabel: string;
  emptyMessage: string;
  className?: string;
}

const WIDTH = 600;
const HEIGHT = 160;
const PADDING = 12;

/**
 * A single-series day trend. `data` is already zero-filled by the RPC (one
 * point per day in range, never a gap), so a flat line at 0 renders
 * correctly rather than looking broken -- only an entirely-empty series
 * (all-zero or no rows at all) falls back to ChartEmptyState.
 */
export function LineChart({ data, ariaLabel, emptyMessage, className }: LineChartProps) {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === 'rtl';
  const total = data.reduce((sum, d) => sum + d.count, 0);

  if (data.length === 0 || total === 0) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  const max = Math.max(...data.map((d) => d.count), 1);
  const innerWidth = WIDTH - PADDING * 2;
  const innerHeight = HEIGHT - PADDING * 2;
  const stepX = data.length > 1 ? innerWidth / (data.length - 1) : 0;
  const baselineY = PADDING + innerHeight;

  const points = data.map((d, index) => {
    const xFromStart = data.length > 1 ? index * stepX : innerWidth / 2;
    const x = PADDING + (isRtl ? innerWidth - xFromStart : xFromStart);
    const y = baselineY - (d.count / max) * innerHeight;
    return { x, y, day: d.day, count: d.count };
  });

  // Safe: `points` is derived 1:1 from `data`, and the early return above
  // guarantees data.length > 0 -- noUncheckedIndexedAccess can't see that.
  const firstPoint = points[0]!;
  const lastPoint = points[points.length - 1]!;

  const linePath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath = `${linePath} L ${lastPoint.x} ${baselineY} L ${firstPoint.x} ${baselineY} Z`;

  const peak = points.reduce((best, p) => (p.count > best.count ? p : best), firstPoint);
  const peakLabel = t('analytics.charts.peakDay', {
    count: peak.count,
    date: new Date(peak.day).toLocaleDateString(i18n.language, { month: 'short', day: 'numeric' }),
  });

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        preserveAspectRatio="none"
        className="h-40 w-full"
        role="img"
        aria-label={ariaLabel}
      >
        <line
          x1={PADDING}
          y1={baselineY}
          x2={WIDTH - PADDING}
          y2={baselineY}
          className="stroke-border"
          strokeWidth={1}
        />
        <path d={areaPath} className="fill-primary/10" stroke="none" />
        <path
          d={linePath}
          className="fill-none stroke-primary"
          strokeWidth={2}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {points.map((p) => (
          <circle key={p.day} cx={p.x} cy={p.y} r={2.5} className="fill-primary" />
        ))}
      </svg>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span dir={isRtl ? 'rtl' : 'ltr'}>
          {new Date(firstPoint.day).toLocaleDateString(i18n.language, {
            month: 'short',
            day: 'numeric',
          })}
          {' – '}
          {new Date(lastPoint.day).toLocaleDateString(i18n.language, {
            month: 'short',
            day: 'numeric',
          })}
        </span>
        <span>{peakLabel}</span>
      </div>
    </div>
  );
}
