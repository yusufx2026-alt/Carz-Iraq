import { Check } from 'lucide-react-native';
import { Pressable, type PressableProps } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';
import { cn } from '@/utils/cn';

export interface CheckboxProps extends Omit<PressableProps, 'onPress'> {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  className?: string;
}

export function Checkbox({
  checked,
  onCheckedChange,
  disabled,
  className,
  ...props
}: CheckboxProps) {
  const checkColor = useThemeColor('primaryForeground');

  return (
    <Pressable
      onPress={() => onCheckedChange(!checked)}
      disabled={disabled}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled: disabled ?? undefined }}
      className={cn(
        'h-5 w-5 items-center justify-center rounded border',
        checked ? 'border-primary bg-primary' : 'border-input bg-background',
        disabled && 'opacity-50',
        className,
      )}
      {...props}
    >
      {checked && <Check size={14} color={checkColor} strokeWidth={3} />}
    </Pressable>
  );
}
