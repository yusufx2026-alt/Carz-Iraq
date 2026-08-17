import { BarChart3 } from 'lucide-react';

/**
 * Prompt 24 §41/§45: an explicit "no data" state, never an empty-looking
 * graph -- every chart primitive below renders this instead of a chart with
 * nothing on it.
 */
export function ChartEmptyState({ message }: { message: string }) {
  return (
    <div
      className="flex min-h-[160px] flex-col items-center justify-center gap-2 text-center"
      role="status"
    >
      <BarChart3 className="h-8 w-8 text-muted-foreground/40" aria-hidden="true" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}
