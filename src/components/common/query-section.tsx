import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { Skeleton } from '@/components/ui/skeleton';
import { Text } from '@/components/ui/text';

import { RetryButton } from './retry-button';

export interface QuerySectionProps<T> {
  title: string;
  /** Rendered alongside the title (e.g. Home's Recently Viewed "Clear" action) -- shown in every state, since it's typically a purely local action that doesn't depend on this section's own query succeeding. */
  headerRight?: React.ReactNode;
  query: UseQueryResult<T[]>;
  renderItem: (item: T) => React.ReactNode;
  keyExtractor: (item: T) => string;
}

/**
 * A titled horizontal row of cards backed by one query -- Home's feed
 * sections (Popular Brands, Featured, ...) and a vehicle detail screen's
 * Similar Vehicles both use this. Unlike QueryBoundary, an empty result
 * hides the whole section (title included) rather than showing an
 * explanatory empty-state box: this is always optional/supplementary
 * content, never the screen's primary purpose the way a search results list
 * is, so no real feed shows a titled "Nothing to recommend" placeholder. A
 * genuine fetch error is still shown, just as a small inline notice, not a
 * full-screen ErrorState -- one section failing must never take the rest of
 * the page down with it.
 */
export function QuerySection<T>({
  title,
  headerRight,
  query,
  renderItem,
  keyExtractor,
}: QuerySectionProps<T>) {
  const { t } = useTranslation();

  const header = (
    <View className="flex-row items-center justify-between">
      <Text variant="heading">{title}</Text>
      {headerRight}
    </View>
  );

  if (query.isPending) {
    return (
      <View className="gap-3">
        {header}
        <View className="flex-row gap-3">
          <Skeleton className="h-40 w-32" />
          <Skeleton className="h-40 w-32" />
          <Skeleton className="h-40 w-32" />
        </View>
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

  if (!query.data || query.data.length === 0) return null;

  return (
    <View className="gap-3">
      {header}
      <FlatList
        data={query.data}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={keyExtractor}
        contentContainerClassName="gap-3"
        renderItem={({ item }) => <>{renderItem(item)}</>}
      />
    </View>
  );
}
