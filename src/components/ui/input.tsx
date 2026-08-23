import type { LucideIcon } from 'lucide-react-native';
import { forwardRef, useId } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';
import { cn } from '@/utils/cn';

import { Text } from './text';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
  /** Leading icon rendered inside the field -- placement follows text flow direction, so it's already on the correct side under RTL with no extra work. */
  icon?: LucideIcon;
}

/**
 * Plain controlled TextInput wrapper (value/onChangeText), meant to be driven
 * by React Hook Form's <Controller> -- RN's TextInput has no name/onChange
 * DOM event for register() to hook into directly.
 */
export const Input = forwardRef<TextInput, InputProps>(
  ({ label, error, helperText, containerClassName, className, icon: Icon, ...props }, ref) => {
    const generatedId = useId();
    const helperId = `${generatedId}-helper`;
    const mutedColor = useThemeColor('mutedForeground');

    return (
      <View className={cn('gap-1.5', containerClassName)}>
        {label && (
          <Text variant="label" nativeID={`${generatedId}-label`}>
            {label}
          </Text>
        )}
        <View
          className={cn(
            'h-14 flex-row items-center gap-2.5 rounded-2xl border border-input bg-background px-4',
            error && 'border-destructive',
            props.editable === false && 'opacity-50',
          )}
        >
          {Icon && <Icon size={18} color={mutedColor} />}
          <TextInput
            ref={ref}
            className={cn(
              'flex-1 text-base text-foreground',
              'placeholder:text-muted-foreground',
              className,
            )}
            accessibilityLabel={label}
            accessibilityLabelledBy={label ? `${generatedId}-label` : undefined}
            {...props}
          />
        </View>
        {(error || helperText) && (
          <Text
            variant="caption"
            nativeID={helperId}
            className={error ? 'text-destructive' : undefined}
          >
            {error ?? helperText}
          </Text>
        )}
      </View>
    );
  },
);
Input.displayName = 'Input';
