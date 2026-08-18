import { Input } from '@/components/ui/input';

export interface SettingJsonListInputProps {
  label: string;
  description?: string;
  value: string[];
  onChange: (value: string[]) => void;
  error?: string;
  disabled?: boolean;
}

/** Generic fallback for a JSON-type setting with no dedicated picker (currently just vehicles.allowed_image_types) -- a comma-separated list of short uppercase tokens, matching the seed data's own ["JPG", "PNG", "WEBP"] shape. */
export function SettingJsonListInput({
  label,
  description,
  value,
  onChange,
  error,
  disabled,
}: SettingJsonListInputProps) {
  return (
    <div className="py-3">
      <Input
        type="text"
        label={label}
        helperText={error ? undefined : description}
        error={error}
        disabled={disabled}
        value={value.join(', ')}
        onChange={(event) => {
          const next = event.target.value
            .split(',')
            .map((item) => item.trim().toUpperCase())
            .filter(Boolean);
          onChange(next);
        }}
      />
    </div>
  );
}
