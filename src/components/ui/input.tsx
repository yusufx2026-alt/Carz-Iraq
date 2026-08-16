import { forwardRef, useId } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { cn } from '@/utils/cn';

import { Text } from './text';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  containerClassName?: string;
}

/**
 * Plain controlled TextInput wrapper (value/onChangeText), meant to be driven
 * by React Hook Form's <Controller> -- RN's TextInput has no name/onChange
 * DOM event for register() to hook into directly.
 */
export const Input = forwardRef<TextInput, InputProps>(
  ({ label, error, helperText, containerClassName, className, ...props }, ref) => {
    const generatedId = useId();
    const helperId = `${generatedId}-helper`;

    return (
      <View className={cn('gap-1.5', containerClassName)}>
        {label && (
          <Text variant="label" nativeID={`${generatedId}-label`}>
            {label}
          </Text>
        )}
        <TextInput
          ref={ref}
          className={cn(
            'h-12 rounded-md border border-input bg-background px-4 text-base text-foreground',
            'placeholder:text-muted-foreground',
            'focus:border-ring',
            error && 'border-destructive',
            props.editable === false && 'opacity-50',
            className,
          )}
          accessibilityLabel={label}
          accessibilityLabelledBy={label ? `${generatedId}-label` : undefined}
          {...props}
        />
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
