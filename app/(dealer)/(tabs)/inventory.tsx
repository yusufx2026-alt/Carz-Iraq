<<<<<<< HEAD
import { Redirect } from 'expo-router';

export default function DealerInventoryScreen() {
  return <Redirect href="/(dealer)/(tabs)/vehicles" />;
=======
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { ErrorState } from '@/components/common/error-state';
import { LoadingState } from '@/components/common/loading-state';
import { Screen } from '@/components/common/screen';
import { VehicleListItem } from '@/components/dealer/vehicle-list-item';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { SearchBar } from '@/components/ui/search-bar';
import { Text } from '@/components/ui/text';
import { LISTING_STATUSES, type ListingStatus } from '@/constants/statuses';
import { useDealerCars } from '@/features/cars/useDealerCars';
import { useActiveShowroomId } from '@/features/dealerContext/useDealerContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import type { DealerCarStatusFilter } from '@/services/cars.service';

const STATUS_FILTERS: DealerCarStatusFilter[] = ['ALL', ...LISTING_STATUSES];

export default function DealerInventoryScreen() {
  const { t } = useTranslation();
  const { showroomIds } = useActiveShowroomId();
  const [status, setStatus] = useState<DealerCarStatusFilter>('ALL');
  const [searchText, setSearchText] = useState('');
  const debouncedQuery = useDebouncedValue(searchText, 300);

  const carsQuery = useDealerCars(showroomIds, status, debouncedQuery);
  const cars = carsQuery.data ?? [];

  return (
    <Screen edges={['top', 'bottom']}>
      <View className="gap-3 pb-3">
        <View className="flex-row items-center justify-between">
          <Text variant="title">{t('nav.inventory')}</Text>
          <Button
            size="sm"
            onPress={() => router.push('/(dealer)/cars/create')}
            accessibilityLabel={t('dealerCars.inventory.addVehicle')}
          >
            <Plus size={16} color="white" />
            <Text className="font-semibold text-primary-foreground">
              {t('dealerCars.inventory.addVehicle')}
            </Text>
          </Button>
        </View>

        <SearchBar
          placeholder={t('dealerCars.inventory.searchPlaceholder')}
          value={searchText}
          onChangeText={setSearchText}
          onClear={() => setSearchText('')}
          clearAccessibilityLabel={t('common.clear')}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-2">
            {STATUS_FILTERS.map((value) => (
              <Pressable
                key={value}
                onPress={() => setStatus(value)}
                accessibilityRole="button"
                accessibilityState={{ selected: status === value }}
              >
                <Badge
                  variant={status === value ? 'default' : 'secondary'}
                  label={
                    value === 'ALL'
                      ? t('dealerCars.inventory.allStatuses')
                      : t(`car.status.${value as ListingStatus}`)
                  }
                />
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>

      {carsQuery.isPending ? (
        <LoadingState />
      ) : carsQuery.isError ? (
        <ErrorState error={carsQuery.error} onRetry={() => void carsQuery.refetch()} />
      ) : cars.length === 0 ? (
        <EmptyState
          title={t('dealerCars.inventory.emptyTitle')}
          description={t('dealerCars.inventory.emptyDescription')}
          actionLabel={t('dealerCars.inventory.addVehicle')}
          onAction={() => router.push('/(dealer)/cars/create')}
        />
      ) : (
        <FlatList
          data={cars}
          keyExtractor={(item) => item.id}
          contentContainerClassName="gap-3 pb-6"
          refreshControl={
            <RefreshControl
              refreshing={carsQuery.isRefetching}
              onRefresh={() => void carsQuery.refetch()}
            />
          }
          renderItem={({ item }) => (
            <VehicleListItem car={item} onPress={() => router.push(`/(dealer)/cars/${item.id}`)} />
          )}
        />
      )}
    </Screen>
  );
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
}
