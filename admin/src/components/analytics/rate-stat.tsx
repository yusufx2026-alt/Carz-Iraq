export interface RateStatProps {
  label: string;
  pct: number | null;
  noDataLabel: string;
}

/**
 * Prompt 24 §32 enforced structurally: `pct` comes straight from a jsonb
 * field the RPC only ever populates when there's real data to compute a
 * rate from (see the migration's *_rate fields) -- there is no code path
 * here that can render a fabricated percentage.
 */
export function RateStat({ label, pct, noDataLabel }: RateStatProps) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      {pct === null ? (
        <p className="text-sm text-muted-foreground">{noDataLabel}</p>
      ) : (
        <p className="text-xl font-semibold text-foreground">{pct}%</p>
      )}
    </div>
  );
}
