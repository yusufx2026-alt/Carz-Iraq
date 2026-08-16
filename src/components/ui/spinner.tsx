import { ActivityIndicator, type ActivityIndicatorProps } from 'react-native';

import { useThemeColor } from '@/hooks/useThemeColor';

export function Spinner({ color, ...props }: ActivityIndicatorProps) {
  const primary = useThemeColor('primary');
  return <ActivityIndicator color={color ?? primary} {...props} />;
}
