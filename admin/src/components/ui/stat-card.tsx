import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { Card, CardContent, CardHeader, CardTitle } from './card';

export interface StatCardProps {
  icon: LucideIcon;
  label: string;
  value: number;
  /** A path (optionally with a query string, e.g. "/vehicles?status=PENDING_REVIEW") to navigate to on click. Omit for a static, non-interactive card. */
  to?: string;
  /** Rendered under the value -- typically a <TrendIndicator />. */
  trend?: ReactNode;
  /** Overrides the default .toLocaleString() -- e.g. formatCurrency for a revenue card. */
  formatValue?: (value: number) => string;
}

/** Shared by the Dashboard's own widgets and the Analytics page's KPI row -- one implementation of "a clickable number with a label." */
export function StatCard({ icon: Icon, label, value, to, trend, formatValue }: StatCardProps) {
  const format = formatValue ?? ((v: number) => v.toLocaleString());
  const content = (
    <Card className="p-5">
      <CardHeader className="flex-row items-center justify-between gap-4 p-0">
        <CardTitle className="p-0">{label}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
      </CardHeader>
      <CardContent className="p-0 pt-3">
        <p className="text-2xl font-semibold text-foreground">{format(value)}</p>
        {trend}
      </CardContent>
    </Card>
  );

  return to ? (
    <Link
      to={to}
      className="block rounded-lg transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {content}
    </Link>
  ) : (
    content
  );
}
