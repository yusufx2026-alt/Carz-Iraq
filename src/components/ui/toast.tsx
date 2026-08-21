import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useToastStore, type ToastVariant } from '@/stores/toastStore';
import { cn } from '@/utils/cn';

import { Text } from './text';

export { toast } from '@/stores/toastStore';

const VARIANT_CLASSES: Record<ToastVariant, string> = {
  default: 'bg-card border-border',
  info: 'bg-card border-border',
  success: 'bg-success border-success',
  warning: 'bg-warning border-warning',
  destructive: 'bg-destructive border-destructive',
};

const VARIANT_TEXT_CLASSES: Record<ToastVariant, string> = {
  default: 'text-card-foreground',
  info: 'text-card-foreground',
  success: 'text-success-foreground',
  warning: 'text-warning-foreground',
  destructive: 'text-destructive-foreground',
};

/** Mounted once in the root layout, above all routes. Screens never render this directly -- trigger toasts via the `toast` helper. */
export function Toaster() {
  const toasts = useToastStore((state) => state.toasts);
  const dismiss = useToastStore((state) => state.dismiss);
  const insets = useSafeAreaInsets();

  if (toasts.length === 0) return null;

  return (
    <View
      pointerEvents="box-none"
      className="absolute inset-x-0 z-50 gap-2 px-4"
      style={{ top: insets.top + 8 }}
    >
      {toasts.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => dismiss(item.id)}
          className={cn('rounded-md border p-4 shadow-sm', VARIANT_CLASSES[item.variant])}
        >
          <Text className={cn('font-semibold', VARIANT_TEXT_CLASSES[item.variant])}>
            {item.title}
          </Text>
          {item.description && (
            <Text className={cn('mt-0.5 text-sm', VARIANT_TEXT_CLASSES[item.variant])}>
              {item.description}
            </Text>
          )}
        </Pressable>
      ))}
    </View>
  );
}
