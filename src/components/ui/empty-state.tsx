import type { LucideIcon } from 'lucide-react-native';
import { Inbox } from 'lucide-react-native';
import { View } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';

import { Button } from './button';
import { Text } from './text';

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  const mutedColor = useThemeColor('mutedForeground');

  return (
    <View className="flex-1 items-center justify-center gap-3 px-8 py-12">
      <View className="items-center justify-center">
        <View className="absolute h-24 w-24 rounded-full bg-primary/10" />
        <Icon size={40} color={mutedColor} />
      </View>
      <View className="gap-1">
        <Text variant="heading" className="text-center">
          {title}
        </Text>
        {description && (
          <Text variant="caption" className="text-center">
            {description}
          </Text>
        )}
      </View>
      {actionLabel && onAction && (
        <Button label={actionLabel} onPress={onAction} className="mt-2 rounded-full" />
      )}
    </View>
  );
}
