export interface MiniStatProps {
  label: string;
  value: number;
}

/** A lighter StatCard for secondary numbers that don't need an icon, trend, or navigation target. */
export function MiniStat({ label, value }: MiniStatProps) {
  return (
    <div className="flex flex-col gap-1 rounded-md border border-border bg-card p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold text-foreground">{value.toLocaleString()}</p>
    </div>
  );
}
