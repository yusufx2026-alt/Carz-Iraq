import { cva, type VariantProps } from 'class-variance-authority';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, type PressableProps } from 'react-native';

import { cn } from '@/utils/cn';

import { Text } from './text';

const buttonVariants = cva('flex-row items-center justify-center gap-2 rounded-2xl', {
  variants: {
    variant: {
      default: 'bg-primary',
      gradient: '',
      destructive: 'bg-destructive',
      outline: 'border border-border bg-transparent',
      secondary: 'bg-secondary',
      ghost: 'bg-transparent',
      link: 'bg-transparent',
    },
    size: {
      default: 'h-14 px-5',
      sm: 'h-9 rounded-xl px-3',
      lg: 'h-14 px-6',
      icon: 'h-11 w-11',
    },
    disabled: {
      true: 'opacity-50',
    },
  },
  defaultVariants: { variant: 'default', size: 'default' },
});

const buttonTextVariants = cva('text-center font-semibold', {
  variants: {
    variant: {
      default: 'text-primary-foreground',
      gradient: 'text-primary-foreground',
      destructive: 'text-destructive-foreground',
      outline: 'text-foreground',
      secondary: 'text-secondary-foreground',
      ghost: 'text-foreground',
      link: 'text-primary underline',
    },
    size: {
      default: 'text-base',
      sm: 'text-sm',
      lg: 'text-lg',
      icon: 'text-base',
    },
  },
  defaultVariants: { variant: 'default', size: 'default' },
});

export interface ButtonProps
  extends Omit<PressableProps, 'children'>, VariantProps<typeof buttonVariants> {
  label?: string;
  loading?: boolean;
  className?: string;
  children?: React.ReactNode;
}

export function Button({
  variant,
  size,
  label,
  loading = false,
  disabled,
  className,
  children,
  style,
  ...props
}: ButtonProps) {
  const isDisabled = disabled || loading;
  const content = (
    <>
      {loading && <ActivityIndicator size="small" color="#FFFFFF" />}
      {!loading && children}
      {!loading && !children && label && (
        <Text className={buttonTextVariants({ variant, size })}>{label}</Text>
      )}
    </>
  );

  if (variant === 'gradient' && !isDisabled) {
    return (
      <Pressable
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={(state) => [
          typeof style === 'function' ? style(state) : style,
          { transform: [{ scale: state.pressed ? 0.97 : 1 }] },
        ]}
        {...props}
      >
        <LinearGradient
          colors={['#DC2626', '#FB7185']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          className={cn(buttonVariants({ variant, size, disabled: isDisabled }), className)}
        >
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      className={cn(buttonVariants({ variant, size, disabled: isDisabled }), className)}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={(state) => [
        typeof style === 'function' ? style(state) : style,
        { transform: [{ scale: state.pressed ? 0.97 : 1 }] },
      ]}
      {...props}
    >
      {content}
    </Pressable>
  );
}
