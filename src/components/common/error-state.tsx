import { CircleAlert } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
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
  const { t } = useTranslation();
  const appError = toAppError(error);
  const destructive = useThemeColor('destructive');

  if (__DEV__) {
    console.error('[ErrorState]', appError.code, appError.cause ?? appError);
  }

  return (
    <View className="flex-1 items-center justify-center gap-3 p-8">
      <View className="items-center justify-center">
        <View className="absolute h-24 w-24 rounded-full bg-destructive/10" />
        <CircleAlert size={40} color={destructive} />
      </View>
      <Text variant="heading" className="text-center">
        {t('errors.boundary.title')}
      </Text>
      <Text variant="caption" className="text-center">
        {appError.message}
      </Text>
      {onRetry && <RetryButton onRetry={onRetry} label={t('common.retry')} className="rounded-full" />}
    </View>
  );
}
