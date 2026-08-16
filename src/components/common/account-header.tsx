import { View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Text } from '@/components/ui/text';

export interface AccountHeaderProps {
  avatarUrl?: string | null;
  name?: string | null;
  subtitle?: string | null;
}

export function AccountHeader({ avatarUrl, name, subtitle }: AccountHeaderProps) {
  return (
    <View className="flex-row items-center gap-3 py-6">
      <Avatar uri={avatarUrl} name={name} size={56} />
      <View>
        <Text variant="heading">{name ?? '—'}</Text>
        {subtitle && <Text variant="caption">{subtitle}</Text>}
      </View>
    </View>
  );
}
