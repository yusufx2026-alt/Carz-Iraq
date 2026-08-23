import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, View } from 'react-native';

import { CarCard } from '@/components/cars/car-card';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { useAuth } from '@/features/auth/useAuth';
import { useFavoriteCars } from '@/features/favorites/useFavorites';
import { useThemeColor } from '@/hooks/useThemeColor';

export default function CustomerFavoritesTabScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const favoritesQuery = useFavoriteCars(userId);
  const primary = useThemeColor('primary');

  return (
    <Screen edges={['top']}>
      <QueryBoundary
        query={favoritesQuery}
        isEmpty={(cars) => cars.length === 0}
        emptyTitle={t('emptyStates.favorites.title')}
        emptyDescription={t('emptyStates.favorites.description')}
      >
        {(cars) => (
          <FlatList
            data={cars}
            keyExtractor={(car) => car.id}
            numColumns={2}
            columnWrapperClassName="gap-3"
            contentContainerClassName="gap-3 pb-6 pt-2"
            refreshControl={
              <RefreshControl
                refreshing={favoritesQuery.isRefetching}
                onRefresh={() => void favoritesQuery.refetch()}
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
          />
        )}
      </QueryBoundary>
    </Screen>
  );
}
