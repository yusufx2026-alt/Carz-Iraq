import { RotateCw } from 'lucide-react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';

export interface RetryButtonProps {
  onRetry: () => void;
  label?: string;
  className?: string;
}

export function RetryButton({ onRetry, label = 'Retry', className }: RetryButtonProps) {
  const foreground = useThemeColor('foreground');

  return (
    <Button variant="outline" onPress={onRetry} className={className}>
      <RotateCw size={16} color={foreground} />
      <Text className="font-semibold text-foreground">{label}</Text>
    </Button>
  );
}
