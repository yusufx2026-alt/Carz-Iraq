import { cva, type VariantProps } from 'class-variance-authority';
import { AlertCircle, CheckCircle2, Info, TriangleAlert } from 'lucide-react-native';
import { View, type ViewProps } from 'react-native';

import type { ThemeColorToken } from '@/constants/theme-colors';
import { useThemeColor } from '@/hooks/useThemeColor';
import { cn } from '@/utils/cn';

import { Text } from './text';

const alertVariants = cva('flex-row gap-3 rounded-md border p-4', {
  variants: {
    variant: {
      info: 'border-info/20 bg-info/10',
      success: 'border-success/20 bg-success/10',
      warning: 'border-warning/20 bg-warning/10',
      destructive: 'border-destructive/20 bg-destructive/10',
    },
  },
  defaultVariants: { variant: 'info' },
});

const ICONS = {
  info: Info,
  success: CheckCircle2,
  warning: TriangleAlert,
  destructive: AlertCircle,
} as const;
const ICON_COLOR_TOKENS: Record<
  NonNullable<VariantProps<typeof alertVariants>['variant']>,
  ThemeColorToken
> = {
  info: 'info',
  success: 'success',
  warning: 'warning',
  destructive: 'destructive',
};

export interface AlertProps extends ViewProps, VariantProps<typeof alertVariants> {
  title: string;
  description?: string;
}

export function Alert({ variant = 'info', title, description, className, ...props }: AlertProps) {
  const Icon = ICONS[variant ?? 'info'];
  const iconColor = useThemeColor(ICON_COLOR_TOKENS[variant ?? 'info']);

  return (
    <View className={cn(alertVariants({ variant }), className)} {...props}>
      <Icon size={20} color={iconColor} />
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold">{title}</Text>
        {description && <Text variant="caption">{description}</Text>}
      </View>
    </View>
  );
}
