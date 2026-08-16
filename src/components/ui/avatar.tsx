import { Image } from 'expo-image';
import { useState } from 'react';
import { View } from 'react-native';

import { cn } from '@/utils/cn';

import { Text } from './text';

export interface AvatarProps {
  uri?: string | null;
  name?: string | null;
  size?: number;
  className?: string;
}

function getInitials(name?: string | null): string {
  if (!name) return '?';
  const parts = name.trim().split(/\s+/);
  const initials = parts
    .slice(0, 2)
    .map((part) => part[0])
    .join('');
  return initials.toUpperCase() || '?';
}

export function Avatar({ uri, name, size = 40, className }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const showFallback = !uri || failed;

  return (
    <View
      className={cn(
        'items-center justify-center overflow-hidden rounded-full bg-secondary',
        className,
      )}
      style={{ width: size, height: size }}
    >
      {showFallback ? (
        <Text style={{ fontSize: size * 0.4 }} className="font-semibold text-secondary-foreground">
          {getInitials(name)}
        </Text>
      ) : (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          contentFit="cover"
          onError={() => setFailed(true)}
          accessibilityLabel={name ?? 'Avatar'}
        />
      )}
    </View>
  );
}
