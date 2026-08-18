import { useId } from 'react';
import { useTranslation } from 'react-i18next';

import { Switch } from '@/components/ui/switch';
import { cn } from '@/utils/cn';

export interface SettingToggleProps {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

/**
 * The on/off text next to the switch (not just the thumb position/color) is
 * the actual accessible state indicator (Prompt 25 §50: "never color alone
 * for enabled/disabled state") -- a color-blind admin or a screenshot in
 * grayscale still reads correctly.
 */
export function SettingToggle({
  label,
  description,
  checked,
  onChange,
  disabled,
}: SettingToggleProps) {
  const { t } = useTranslation();
  const labelId = useId();

  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div className="flex flex-col gap-0.5">
        <span id={labelId} className="text-sm font-medium text-foreground">
          {label}
        </span>
        {description && <p className="text-xs text-muted-foreground">{description}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <span
          className={cn('text-xs font-medium', checked ? 'text-primary' : 'text-muted-foreground')}
        >
          {checked ? t('common.on') : t('common.off')}
        </span>
        <Switch
          checked={checked}
          onCheckedChange={onChange}
          disabled={disabled}
          aria-labelledby={labelId}
        />
      </div>
    </div>
  );
}
