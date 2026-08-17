import { cn } from '@/utils/cn';

import { ChartEmptyState } from './chart-empty-state';

export interface RankingTableRow {
  label: string;
  sublabel?: string;
  value: number;
}

export interface RankingTableProps {
  rows: RankingTableRow[];
  emptyMessage: string;
  formatValue?: (value: number) => string;
  className?: string;
}

/** An <ol> so assistive tech announces "1 of N" for free -- this is a ranking, not an unordered list. */
export function RankingTable({ rows, emptyMessage, formatValue, className }: RankingTableProps) {
  if (rows.length === 0) {
    return <ChartEmptyState message={emptyMessage} />;
  }

  const max = Math.max(...rows.map((r) => r.value), 1);
  const format = formatValue ?? ((v: number) => v.toLocaleString());

  return (
    <ol className={cn('flex flex-col divide-y divide-border', className)}>
      {rows.map((row, index) => (
        <li key={`${row.label}-${index}`} className="flex items-center gap-3 py-2.5">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground">
            {index + 1}
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm text-foreground">{row.label}</span>
              <span className="shrink-0 text-sm font-medium text-foreground">
                {format(row.value)}
              </span>
            </div>
            {row.sublabel && (
              <span className="truncate text-xs text-muted-foreground">{row.sublabel}</span>
            )}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${(row.value / max) * 100}%` }}
              />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
