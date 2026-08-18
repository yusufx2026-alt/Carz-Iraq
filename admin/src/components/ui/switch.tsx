import { type ButtonHTMLAttributes, forwardRef, useId } from 'react';

import { cn } from '@/utils/cn';

export interface SwitchProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onChange' | 'value'
> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
}

/**
 * A real toggle switch (role="switch"), not a styled checkbox -- a native
 * <button> gets keyboard operation (Space/Enter) for free. The thumb moves
 * via flexbox justify-content rather than a translate-x transform, so it
 * flips correctly under dir="rtl" with no separate RTL-specific styling
 * (Prompt 25 §49/§50): never relies on color alone since the caller is
 * expected to pair this with an on/off text label (see SettingToggle).
 */
export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(
  ({ checked, onCheckedChange, disabled, className, id, ...props }, ref) => {
    const generatedId = useId();
    const switchId = id ?? generatedId;

    return (
      <button
        ref={ref}
        type="button"
        role="switch"
        id={switchId}
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onCheckedChange(!checked)}
        className={cn(
          'inline-flex h-6 w-11 shrink-0 items-center rounded-full border border-transparent p-0.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50',
          checked ? 'justify-end bg-primary' : 'justify-start bg-input',
          className,
        )}
        {...props}
      >
        <span aria-hidden="true" className="block h-5 w-5 rounded-full bg-background shadow" />
      </button>
    );
  },
);
Switch.displayName = 'Switch';
