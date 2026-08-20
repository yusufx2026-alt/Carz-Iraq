import type { UseQueryResult } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { RetryButton } from '@/components/common/retry-button';
import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';

export interface DashboardPreviewSectionProps<T> {
  title: string;
  query: UseQueryResult<T[]>;
  renderItem: (item: T) => React.ReactNode;
  keyExtractor: (item: T) => string;
  emptyLabel: string;
  viewAllHref?: Href;
}

/**
 * The Dashboard's own vertical-list section shape (New Car Requests,
 * Upcoming Appointments, Recent Messages, Recent Activity) -- deliberately
 * separate from QuerySection (Home's horizontal card-row shape) for a real
 * semantic reason, not just layout: an empty dashboard section ("no
 * upcoming appointments") is itself informative and shown, where an empty
 * Home feed row is just noise QuerySection hides entirely.
 */
export function DashboardPreviewSection<T>({
  title,
  query,
  renderItem,
  keyExtractor,
  emptyLabel,
  viewAllHref,
}: DashboardPreviewSectionProps<T>) {
  const { t } = useTranslation();

  const header = (
    <View className="flex-row items-center justify-between">
      <Text variant="heading">{title}</Text>
      {viewAllHref && (query.data?.length ?? 0) > 0 && (
        <Pressable onPress={() => router.push(viewAllHref)} accessibilityRole="button">
          <Text variant="caption" className="text-primary">
            {t('common.seeAll')}
          </Text>
        </Pressable>
      )}
    </View>
  );

  if (query.isPending) {
    return (
      <View className="gap-3">
        {header}
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </View>
    );
  }

  if (query.isError) {
    return (
      <View className="gap-2">
        {header}
        <View className="flex-row items-center justify-between rounded-md border border-border p-3">
          <Text variant="caption" className="flex-1">
            {t('errors.sectionLoad')}
          </Text>
          <RetryButton onRetry={() => void query.refetch()} label={t('common.retry')} />
        </View>
      </View>
    );
  }

  const items = query.data ?? [];

  return (
    <View className="gap-3">
      {header}
      {items.length === 0 ? (
        <View className="items-center rounded-md border border-dashed border-border py-6">
          <Text variant="caption" className="text-muted-foreground">
            {emptyLabel}
          </Text>
        </View>
      ) : (
        <View className="gap-2">
          {items.map((item) => (
            <View key={keyExtractor(item)}>{renderItem(item)}</View>
          ))}
        </View>
      )}
    </View>
  );
}
