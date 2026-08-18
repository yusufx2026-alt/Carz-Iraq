import { Input } from '@/components/ui/input';

export interface SettingNumberInputProps {
  label: string;
  description?: string;
  value: number;
  onChange: (value: number) => void;
  error?: string;
  min?: number;
  max?: number;
  disabled?: boolean;
}

/** Empty/non-numeric input is left uncommitted (value unchanged) rather than coercing to 0 -- 0 is a valid, very different setting value from "not entered yet". */
export function SettingNumberInput({
  label,
  description,
  value,
  onChange,
  error,
  min,
  max,
  disabled,
}: SettingNumberInputProps) {
  return (
    <div className="py-3">
      <Input
        type="number"
        inputMode="numeric"
        label={label}
        helperText={error ? undefined : description}
        error={error}
        min={min}
        max={max}
        disabled={disabled}
        value={Number.isFinite(value) ? value : ''}
        onChange={(event) => {
          const raw = event.target.value;
          if (raw === '') return;
          const next = Number(raw);
          if (Number.isFinite(next)) onChange(next);
        }}
      />
    </div>
  );
}
