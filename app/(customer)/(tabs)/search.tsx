<<<<<<< HEAD
import { Redirect } from 'expo-router';

export default function SearchScreen() {
  return <Redirect href="/(customer)/(tabs)/explore" />;
=======
import { router } from 'expo-router';
import { SlidersHorizontal } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, View } from 'react-native';

import { CarCard } from '@/components/cars/car-card';
import { FilterSheet } from '@/components/cars/filter-sheet';
import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchBar } from '@/components/ui/search-bar';
import { Select, type SelectOption } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { useSearchCars } from '@/features/cars/useCars';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useFiltersStore, type CarFilters, type SortOption } from '@/stores/filtersStore';
import { useRecentSearchesStore } from '@/stores/recentSearchesStore';

const SORT_VALUES: SortOption[] = ['newest', 'price_asc', 'price_desc', 'year_desc', 'mileage_asc'];

function countActiveFilters(filters: CarFilters): number {
  const keys: (keyof CarFilters)[] = [
    'brandId',
    'modelId',
    'priceMin',
    'priceMax',
    'yearMin',
    'yearMax',
    'mileageMax',
    'bodyType',
    'fuelType',
    'transmission',
    'condition',
    'color',
    'governorate',
    'showroomId',
  ];
  return keys.filter((key) => filters[key] != null).length;
}

/**
 * Explore/Search: debounced free-text search, every filter dimension via
 * FilterSheet, sort, and infinite-scroll results -- cars.service.ts's
 * searchCars() already supports all of this against real indexes
 * (docs/DATABASE.md §7); this screen was the only missing piece.
 */
export default function ExploreScreen() {
  const { t } = useTranslation();
  const foreground = useThemeColor('foreground');
  const primary = useThemeColor('primary');
  const filters = useFiltersStore((state) => state.filters);
  const setFilter = useFiltersStore((state) => state.setFilter);
  const recentTerms = useRecentSearchesStore((state) => state.terms);
  const recordSearch = useRecentSearchesStore((state) => state.recordSearch);
  const clearRecentSearches = useRecentSearchesStore((state) => state.clear);

  const [searchText, setSearchText] = useState(filters.query);
  const debouncedText = useDebouncedValue(searchText, 400);
  const [filterSheetVisible, setFilterSheetVisible] = useState(false);

  useEffect(() => {
    setFilter('query', debouncedText);
    if (debouncedText.trim()) recordSearch(debouncedText.trim());
  }, [debouncedText, setFilter, recordSearch]);

  const searchQuery = useSearchCars(filters, filters.sort);
  const results = searchQuery.data?.pages.flatMap((page) => page.cars) ?? [];
  const activeFilterCount = countActiveFilters(filters);

  const sortOptions: SelectOption<SortOption>[] = SORT_VALUES.map((value) => ({
    value,
    label: t(`sortOptions.${value}`),
  }));

  return (
    <Screen edges={['top']}>
      <View className="gap-3 pb-3">
        <SearchBar
          placeholder={t('home.searchPlaceholder')}
          value={searchText}
          onChangeText={setSearchText}
          onClear={() => setSearchText('')}
          clearAccessibilityLabel={t('common.clear')}
        />
        <View className="flex-row gap-3">
          <Pressable
            onPress={() => setFilterSheetVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={t('common.filters')}
            className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-md border border-input"
          >
            <SlidersHorizontal size={16} color={foreground} />
            <Text>{t('common.filters')}</Text>
            {activeFilterCount > 0 && (
              <Badge label={String(activeFilterCount)} variant="destructive" />
            )}
          </Pressable>
          <View className="flex-1">
            <Select
              placeholder={t('common.sort')}
              value={filters.sort}
              options={sortOptions}
              onChange={(value) => setFilter('sort', value)}
            />
          </View>
        </View>

        {!searchText && recentTerms.length > 0 && (
          <View className="gap-2">
            <View className="flex-row items-center justify-between">
              <Text variant="label">{t('explore.recentSearches')}</Text>
              <Pressable onPress={clearRecentSearches} accessibilityRole="button">
                <Text variant="caption" className="text-primary">
                  {t('home.clearHistory')}
                </Text>
              </Pressable>
            </View>
            <View className="flex-row flex-wrap gap-2">
              {recentTerms.map((term) => (
                <Pressable
                  key={term}
                  onPress={() => setSearchText(term)}
                  accessibilityRole="button"
                >
                  <Badge label={term} variant="secondary" />
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </View>

      {searchQuery.isPending ? (
        <LoadingState />
      ) : searchQuery.isError ? (
        <ErrorState error={searchQuery.error} onRetry={() => void searchQuery.refetch()} />
      ) : results.length === 0 ? (
        <EmptyState
          title={t('emptyStates.search.title')}
          description={t('emptyStates.search.description')}
        />
      ) : (
        <FlatList
          data={results}
          keyExtractor={(car) => car.id}
          numColumns={2}
          columnWrapperClassName="gap-3"
          contentContainerClassName="gap-3 pb-6"
          removeClippedSubviews
          maxToRenderPerBatch={10}
          windowSize={7}
          refreshControl={
            <RefreshControl
              refreshing={searchQuery.isRefetching && !searchQuery.isFetchingNextPage}
              onRefresh={() => void searchQuery.refetch()}
              tintColor={primary}
            />
          }
          renderItem={({ item }) => (
            <View className="flex-1">
              <CarCard
                car={item}
                coverImageUrl={item.coverImageUrl}
                onPress={() => router.push(`/(customer)/cars/${item.id}`)}
              />
            </View>
          )}
          onEndReachedThreshold={0.5}
          onEndReached={() => {
            if (searchQuery.hasNextPage && !searchQuery.isFetchingNextPage) {
              void searchQuery.fetchNextPage();
            }
          }}
          ListFooterComponent={searchQuery.isFetchingNextPage ? <LoadingState /> : null}
        />
      )}

      <FilterSheet
        visible={filterSheetVisible}
        onClose={() => setFilterSheetVisible(false)}
        onApply={() => {}}
      />
    </Screen>
  );
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
}
