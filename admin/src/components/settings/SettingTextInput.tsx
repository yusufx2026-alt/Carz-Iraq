import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export interface SettingTextInputProps {
  label: string;
  description?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  multiline?: boolean;
  dir?: 'rtl' | 'ltr';
  disabled?: boolean;
}

export function SettingTextInput({
  label,
  description,
  value,
  onChange,
  error,
  multiline,
  dir,
  disabled,
}: SettingTextInputProps) {
  const helperText = error ? undefined : description;

  return (
    <div className="py-3">
      {multiline ? (
        <Textarea
          label={label}
          helperText={helperText}
          error={error}
          dir={dir}
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      ) : (
        <Input
          type="text"
          label={label}
          helperText={helperText}
          error={error}
          dir={dir}
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </div>
  );
}
