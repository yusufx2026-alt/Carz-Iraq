import { cva, type VariantProps } from 'class-variance-authority';
import { Text as RNText, type TextProps as RNTextProps } from 'react-native';

import { cn } from '@/utils/cn';

const textVariants = cva('text-foreground', {
  variants: {
    variant: {
      default: 'text-base',
      title: 'text-2xl font-bold',
      heading: 'text-xl font-semibold',
      subheading: 'text-lg font-semibold',
      body: 'text-base',
      caption: 'text-sm text-muted-foreground',
      label: 'text-sm font-medium',
    },
  },
  defaultVariants: { variant: 'default' },
});

export interface TextProps extends RNTextProps, VariantProps<typeof textVariants> {
  className?: string;
}

/** Base text primitive every other component should use instead of RN's <Text> directly, so typography stays centralized. */
export function Text({ variant, className, ...props }: TextProps) {
  return <RNText className={cn(textVariants({ variant }), className)} {...props} />;
}
