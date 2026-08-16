import { CircleAlert } from 'lucide-react-native';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';
import { toAppError } from '@/utils/errors';

import { RetryButton } from './retry-button';

export interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
}

/** Renders any thrown error as a safe, understandable message -- never the raw error, via toAppError(). */
export function ErrorState({ error, onRetry }: ErrorStateProps) {
  const appError = toAppError(error);
  const destructive = useThemeColor('destructive');

  if (__DEV__) {
    console.error('[ErrorState]', appError.code, appError.cause ?? appError);
  }

  return (
    <View className="flex-1 items-center justify-center gap-3 p-8">
      <CircleAlert size={40} color={destructive} />
      <Text variant="heading" className="text-center">
        Something went wrong
      </Text>
      <Text variant="caption" className="text-center">
        {appError.message}
      </Text>
      {onRetry && <RetryButton onRetry={onRetry} />}
    </View>
  );
}
