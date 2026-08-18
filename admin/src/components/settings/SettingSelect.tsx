import { Select } from '@/components/ui/select';

export interface SettingSelectProps {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
  disabled?: boolean;
}

/** Options are short technical tokens (currency/format codes) shown as-is, not translated per-value -- see SettingField's dispatch comment. */
export function SettingSelect({
  label,
  description,
  value,
  onChange,
  options,
  disabled,
}: SettingSelectProps) {
  return (
    <div className="flex flex-col gap-1.5 py-3">
      <Select
        label={label}
        disabled={disabled}
        options={options.map((option) => ({ value: option, label: option }))}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </div>
  );
}
