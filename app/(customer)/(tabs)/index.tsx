import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { CarCard } from '@/components/cars/car-card';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { usePublishedCars } from '@/features/cars/useCars';

/**
 * The first real vertical slice through the whole stack: Supabase (RLS-gated
 * public read) -> services/cars.service.ts -> features/cars/useCars.ts
 * (TanStack Query) -> QueryBoundary -> UI. Every other data-driven screen in
 * later phases follows this same shape.
 */
export default function CustomerHomeScreen() {
  const { t } = useTranslation();
  const carsQuery = usePublishedCars();

  return (
    <Screen edges={['top']}>
      <View className="py-4">
        <Text variant="title">{t('app.name')}</Text>
        <Text variant="caption">{t('app.tagline')}</Text>
      </View>

      <QueryBoundary
        query={carsQuery}
        isEmpty={(cars) => cars.length === 0}
        emptyTitle={t('emptyStates.search.title')}
        emptyDescription={t('emptyStates.search.description')}
      >
        {(cars) => (
          <FlatList
            data={cars}
            keyExtractor={(item) => item.id}
            numColumns={2}
            columnWrapperClassName="gap-3"
            contentContainerClassName="gap-3 pb-6"
            ListHeaderComponent={
              <Card className="mb-3">
                <CardContent className="flex-row items-center justify-between">
                  <View className="flex-1 pe-3">
                    <Text variant="heading">{t('carRequest.homeCta.title')}</Text>
                    <Text variant="caption">{t('carRequest.homeCta.subtitle')}</Text>
                  </View>
                  <Button
                    label={t('carRequest.homeCta.action')}
                    onPress={() => router.push('/(customer)/requests/create')}
                  />
                </CardContent>
              </Card>
            }
            renderItem={({ item }) => (
              <View className="flex-1">
                <CarCard car={item} onPress={() => router.push(`/(customer)/cars/${item.id}`)} />
              </View>
            )}
          />
        )}
      </QueryBoundary>
    </Screen>
  );
}
