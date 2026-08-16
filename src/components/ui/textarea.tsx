import { forwardRef } from 'react';
import { TextInput } from 'react-native';

import { cn } from '@/utils/cn';

import { Input, type InputProps } from './input';

export interface TextAreaProps extends InputProps {
  rows?: number;
}

/**
 * NativeWind resolves className strings via static analysis at build time,
 * so a dynamic value like `min-h-[${rows * 24}px]` would never be picked up
 * -- the row-driven height goes through the `style` prop instead, which
 * always works for runtime values.
 */
export const TextArea = forwardRef<TextInput, TextAreaProps>(
  ({ rows = 4, className, style, ...props }, ref) => {
    return (
      <Input
        ref={ref}
        multiline
        numberOfLines={rows}
        textAlignVertical="top"
        className={cn('h-auto py-3', className)}
        style={[{ minHeight: rows * 24 }, style]}
        {...props}
      />
    );
  },
);
TextArea.displayName = 'TextArea';
