import { cn } from '@/utils/cn';

import { ChartEmptyState } from './chart-empty-state';

export interface DonutChartDatum {
  label: string;
  value: number;
}

export interface DonutChartProps {
  data: DonutChartDatum[];
  ariaLabel: string;
  emptyMessage: string;
  formatValue?: (value: number) => string;
  className?: string;
}

const SLICE_STROKE = [
  'stroke-primary',
  'stroke-info',
  'stroke-success',
  'stroke-warning',
  'stroke-destructive',
  'stroke-accent-foreground',
  'stroke-muted-foreground',
];
const SLICE_BG = [
  'bg-primary',
  'bg-info',
  'bg-success',
  'bg-warning',
  'bg-destructive',
  'bg-accent-foreground',
  'bg-muted-foreground',
];

const SIZE = 120;
const STROKE_WIDTH = 18;
const RADIUS = (SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * The circle carries no information a screen reader can use (color alone),
 * so the legend list beside it -- exact count + percentage per category --
 * is the real accessible data, not a decorative afterthought.
 */
export function DonutChart({
  data,
  ariaLabel,
  emptyMessage,
  formatValue,
  className,
}: DonutChartProps) {
  const nonZero = data.filter((d) => d.value > 0);
  const total = nonZero.reduce((sum, d) => sum + d.value, 0);

  if (total === 0) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  const format = formatValue ?? ((v: number) => v.toLocaleString());

  let cumulative = 0;
  const slices = nonZero.map((d, index) => {
    const fraction = d.value / total;
    const dashArray = `${fraction * CIRCUMFERENCE} ${CIRCUMFERENCE - fraction * CIRCUMFERENCE}`;
    const dashOffset = -cumulative * CIRCUMFERENCE;
    cumulative += fraction;
    return { ...d, dashArray, dashOffset, colorIndex: index % SLICE_STROKE.length };
  });

  return (
    <div className={cn('flex flex-col items-center gap-5 sm:flex-row', className)}>
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={ariaLabel}
        className="shrink-0 -rotate-90"
      >
        <circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          className="fill-none stroke-muted"
          strokeWidth={STROKE_WIDTH}
        />
        {slices.map((s) => (
          <circle
            key={s.label}
            cx={SIZE / 2}
            cy={SIZE / 2}
            r={RADIUS}
            className={cn('fill-none', SLICE_STROKE[s.colorIndex])}
            strokeWidth={STROKE_WIDTH}
            strokeDasharray={s.dashArray}
            strokeDashoffset={s.dashOffset}
          />
        ))}
      </svg>
      <ul className="flex w-full flex-1 flex-col gap-1.5 text-xs">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center justify-between gap-2">
            <span className="flex min-w-0 items-center gap-2 text-foreground">
              <span
                className={cn('h-2.5 w-2.5 shrink-0 rounded-full', SLICE_BG[s.colorIndex])}
                aria-hidden="true"
              />
              <span className="truncate">{s.label}</span>
            </span>
            <span className="shrink-0 font-medium text-muted-foreground">
              {format(s.value)} ({Math.round((s.value / total) * 100)}%)
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
