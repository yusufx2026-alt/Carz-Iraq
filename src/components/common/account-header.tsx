import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';

export interface AccountHeaderProps {
  avatarUrl?: string | null;
  name?: string | null;
  subtitle?: string | null;
  /** Navigates to Edit Profile when provided -- omit to keep this a static display (e.g. dealer/admin, which don't have an edit-profile screen yet). */
  onPress?: () => void;
}

export function AccountHeader({ avatarUrl, name, subtitle, onPress }: AccountHeaderProps) {
  const mutedColor = useThemeColor('mutedForeground');

  const content = (
    <View className="flex-row items-center gap-3 py-6">
      <Avatar uri={avatarUrl} name={name} size={56} />
      <View className="flex-1">
        <Text variant="heading">{name ?? '—'}</Text>
        {subtitle && <Text variant="caption">{subtitle}</Text>}
      </View>
      {onPress && <ChevronRight size={18} color={mutedColor} />}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable onPress={onPress} accessibilityRole="button">
      {content}
    </Pressable>
  );
}
