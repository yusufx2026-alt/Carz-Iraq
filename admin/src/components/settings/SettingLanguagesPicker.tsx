import { LANGUAGE_META, SUPPORTED_LANGUAGES } from '@/constants/languages';

export interface SettingLanguagesPickerProps {
  label: string;
  description?: string;
  value: string[];
  onChange: (value: string[]) => void;
  disabled?: boolean;
}

/**
 * A fixed checkbox list rather than a free-text JSON editor -- this
 * setting's value must stay one of the codes both apps actually ship, so
 * the UI can't produce an unsupported one by typo. Reuses the same
 * SUPPORTED_LANGUAGES/LANGUAGE_META the app's own language switcher uses
 * (Header.tsx) rather than a second hardcoded list -- adding Kurdish
 * (Prompt 25 §21) means adding it there once both apps ship 'ku'
 * translations, and this picker picks it up automatically.
 */
export function SettingLanguagesPicker({
  label,
  description,
  value,
  onChange,
  disabled,
}: SettingLanguagesPickerProps) {
  function toggle(code: string, checked: boolean) {
    if (!checked && value.length <= 1) return; // at least one supported language, always
    onChange(checked ? [...value, code] : value.filter((existing) => existing !== code));
  }

  return (
    <div className="flex flex-col gap-2 py-3">
      <span className="text-sm font-medium text-foreground">{label}</span>
      <div className="flex flex-col gap-2">
        {SUPPORTED_LANGUAGES.map((code) => {
          const checked = value.includes(code);
          const onlyOneLeft = checked && value.length <= 1;
          return (
            <label key={code} className="flex items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary disabled:cursor-not-allowed disabled:opacity-50"
                checked={checked}
                disabled={disabled || onlyOneLeft}
                onChange={(event) => toggle(code, event.target.checked)}
              />
              {LANGUAGE_META[code].nativeName}
            </label>
          );
        })}
      </div>
      {description && <p className="text-xs text-muted-foreground">{description}</p>}
    </div>
  );
}
