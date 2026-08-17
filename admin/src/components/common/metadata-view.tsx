import { useTranslation } from 'react-i18next';

function formatKey(key: string): string {
  return key
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function formatValue(value: unknown): string {
  if (value === null || value === undefined) return '—';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

/**
 * Renders audit_logs.metadata as labeled fields, never as raw JSON (Prompt
 * 22 §23: "Do not display raw JSON as the primary UI. Format it into
 * readable fields."). The {from, to} shape every status-change trigger in
 * this schema writes (docs/DATABASE.md §9) gets its own compact rendering;
 * anything else falls back to one row per key.
 */
export function MetadataView({ metadata }: { metadata: unknown }) {
  const { t } = useTranslation();

  if (!metadata || typeof metadata !== 'object' || Object.keys(metadata).length === 0) {
    return <p className="text-sm text-muted-foreground">{t('activity.detail.noMetadata')}</p>;
  }

  const entries = Object.entries(metadata as Record<string, unknown>);
  if (entries.length === 2 && 'from' in (metadata as object) && 'to' in (metadata as object)) {
    const { from, to } = metadata as { from: unknown; to: unknown };
    return (
      <p className="text-sm text-foreground">
        {formatValue(from)} <span aria-hidden="true">→</span> {formatValue(to)}
      </p>
    );
  }

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
      {entries.map(([key, value]) => (
        <div key={key} className="flex flex-col gap-0.5">
          <dt className="text-xs text-muted-foreground">{formatKey(key)}</dt>
          <dd className="text-foreground">{formatValue(value)}</dd>
        </div>
      ))}
    </dl>
  );
}
