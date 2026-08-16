import { Image } from 'expo-image';
import { Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Text } from '@/components/ui/text';
import { useCar } from '@/features/cars/useCars';
import { getPublicUrl } from '@/lib/storage';
import { useLocaleStore } from '@/stores/localeStore';
import { formatCurrency, formatNumber } from '@/utils/currency';

export default function CarDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const carQuery = useCar(id);
  const language = useLocaleStore((state) => state.language);

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: '' }} />
      <QueryBoundary query={carQuery}>
        {(car) => {
          const cover = car.images.find((image) => image.is_cover) ?? car.images[0];
          return (
            <ScrollView contentContainerClassName="gap-4 pb-10">
              <View className="-mx-4 aspect-[16/10] bg-muted">
                {cover && (
                  <Image
                    source={{ uri: getPublicUrl('car-images', cover.storage_path) }}
                    style={{ flex: 1 }}
                    contentFit="cover"
                  />
                )}
              </View>

              <View className="gap-1">
                <Text variant="title">{car.title}</Text>
                <Text variant="heading" className="text-primary">
                  {formatCurrency(car.price_amount, car.price_currency, language)}
                </Text>
              </View>

              <View className="flex-row flex-wrap gap-2">
                <Badge variant="secondary" label={String(car.year)} />
                <Badge variant="secondary" label={`${formatNumber(car.mileage_km, language)} km`} />
                {car.transmission && <Badge variant="secondary" label={car.transmission} />}
                {car.fuel_type && <Badge variant="secondary" label={car.fuel_type} />}
              </View>

              {car.description && (
                <>
                  <Separator />
                  <Text>{car.description}</Text>
                </>
              )}
            </ScrollView>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}
