import { View, type ViewProps } from 'react-native';

import { cn } from '@/utils/cn';

import { Text, type TextProps } from './text';

export function Card({ className, ...props }: ViewProps) {
  return (
    <View className={cn('rounded-2xl border border-border bg-card p-4', className)} {...props} />
  );
}

export function CardHeader({ className, ...props }: ViewProps) {
  return <View className={cn('mb-3 gap-1', className)} {...props} />;
}

export function CardTitle({ className, ...props }: TextProps) {
  return <Text variant="heading" className={className} {...props} />;
}

export function CardDescription({ className, ...props }: TextProps) {
  return <Text variant="caption" className={className} {...props} />;
}

export function CardContent({ className, ...props }: ViewProps) {
  return <View className={cn('gap-2', className)} {...props} />;
}

export function CardFooter({ className, ...props }: ViewProps) {
  return <View className={cn('mt-3 flex-row items-center gap-2', className)} {...props} />;
}
