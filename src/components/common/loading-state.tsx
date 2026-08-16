import { View } from 'react-native';

import { Spinner } from '@/components/ui/spinner';
import { Text } from '@/components/ui/text';

export interface LoadingStateProps {
  message?: string;
}

export function LoadingState({ message }: LoadingStateProps) {
  return (
    <View className="flex-1 items-center justify-center gap-3 p-8">
      <Spinner size="large" />
      {message && <Text variant="caption">{message}</Text>}
    </View>
  );
}
