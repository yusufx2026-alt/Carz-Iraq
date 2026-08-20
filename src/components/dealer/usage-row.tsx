import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useThemeColor } from '@/hooks/useThemeColor';

export function UsageRow({
  label,
  used,
  limit,
}: {
  label: string;
  used: number;
  limit: number | null;
}) {
  const { t } = useTranslation();
  const primary = useThemeColor('primary');
  const destructive = useThemeColor('destructive');
  const muted = useThemeColor('muted');
  const atLimit = limit != null && used >= limit;
  const ratio = limit ? Math.min(used / limit, 1) : 0;

  return (
    <View className="gap-1">
      <View className="flex-row items-center justify-between">
        <Text variant="caption">{label}</Text>
        <Text variant="caption" className={atLimit ? 'text-destructive' : undefined}>
          {limit == null ? t('dealerHome.usage.unlimited', { used }) : `${used} / ${limit}`}
        </Text>
      </View>
      {limit != null && (
        <View className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: muted }}>
          <View
            className="h-full rounded-full"
            style={{ width: `${ratio * 100}%`, backgroundColor: atLimit ? destructive : primary }}
          />
        </View>
      )}
    </View>
  );
}
