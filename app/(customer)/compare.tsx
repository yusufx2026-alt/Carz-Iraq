import { Image } from 'expo-image';
import { Stack, router } from 'expo-router';
import { GitCompare, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import type { LanguageCode } from '@/constants/languages';
import { useAuth } from '@/features/auth/useAuth';
import {
  useClearComparison,
  useComparisonCars,
  useRemoveFromComparison,
} from '@/features/comparisons/useComparisons';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useLocaleStore } from '@/stores/localeStore';
import type { CarSummary } from '@/types/car';
import { formatCurrency, formatNumber } from '@/utils/currency';

const COLUMN_WIDTH = 144;
const LABEL_WIDTH = 100;
const ROW_HEIGHT = 44;

interface SpecRow {
  key: string;
  label: string;
  getValue: (car: CarSummary, language: LanguageCode) => string;
}

export default function CompareCarsScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const comparisonQuery = useComparisonCars(userId);
  const removeFromComparison = useRemoveFromComparison();
  const clearComparison = useClearComparison();
  const mutedColor = useThemeColor('mutedForeground');
  const destructive = useThemeColor('destructive');

  const specRows: SpecRow[] = [
    {
      key: 'price',
      label: t('car.price'),
      getValue: (car, lang) => formatCurrency(car.price_amount, car.price_currency, lang),
    },
    { key: 'year', label: t('car.year'), getValue: (car) => String(car.year) },
    {
      key: 'mileage',
      label: t('car.mileage'),
      getValue: (car, lang) => `${formatNumber(car.mileage_km, lang)} km`,
    },
    {
      key: 'condition',
      label: t('car.condition'),
      getValue: (car) => t(`car.condition_.${car.condition}`),
    },
    {
      key: 'bodyType',
      label: t('car.bodyType'),
      getValue: (car) => (car.body_type ? t(`bodyTypes.${car.body_type}`) : '--'),
    },
    {
      key: 'fuelType',
      label: t('car.fuelType'),
      getValue: (car) => (car.fuel_type ? t(`fuelTypes.${car.fuel_type}`) : '--'),
    },
    {
      key: 'transmission',
      label: t('car.transmission'),
      getValue: (car) => (car.transmission ? t(`transmissionTypes.${car.transmission}`) : '--'),
    },
    {
      key: 'exteriorColor',
      label: t('car.exteriorColor'),
      getValue: (car) => car.exterior_color ?? '--',
    },
  ];

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: t('nav.compare') }} />
      <QueryBoundary
        query={comparisonQuery}
        isEmpty={(cars) => cars.length === 0}
        emptyTitle={t('emptyStates.compare.title')}
        emptyDescription={t('emptyStates.compare.description')}
      >
        {(cars) => (
          <View className="flex-1 gap-3">
            <View className="flex-row justify-end">
              <Pressable
                onPress={() => userId && clearComparison.mutate(userId)}
                accessibilityRole="button"
              >
                <Text variant="caption" className="text-primary">
                  {t('home.clearHistory')}
                </Text>
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View className="flex-row">
                <View style={{ width: LABEL_WIDTH }}>
                  <View style={{ height: 180 }} />
                  {specRows.map((row) => (
                    <View
                      key={row.key}
                      style={{ height: ROW_HEIGHT }}
                      className="justify-center border-t border-border pe-2"
                    >
                      <Text variant="caption" numberOfLines={2}>
                        {row.label}
                      </Text>
                    </View>
                  ))}
                </View>

                {cars.map((car) => (
                  <View key={car.id} style={{ width: COLUMN_WIDTH }} className="ps-2">
                    <Pressable
                      onPress={() => router.push(`/(customer)/cars/${car.id}`)}
                      style={{ height: 180 }}
                      className="gap-1.5"
                    >
                      <View className="flex-row justify-end">
                        <Pressable
                          onPress={() =>
                            userId &&
                            removeFromComparison.mutate({ profileId: userId, carId: car.id })
                          }
                          accessibilityRole="button"
                          accessibilityLabel={t('common.remove')}
                          className="rounded-full bg-secondary p-1"
                        >
                          <X size={14} color={destructive} />
                        </Pressable>
                      </View>
                      <View className="h-24 w-full overflow-hidden rounded-md bg-muted">
                        {car.coverImageUrl && (
                          <Image
                            source={{ uri: car.coverImageUrl }}
                            style={{ flex: 1 }}
                            contentFit="cover"
                          />
                        )}
                      </View>
                      <Text variant="label" numberOfLines={2}>
                        {car.title}
                      </Text>
                    </Pressable>

                    {specRows.map((row) => (
                      <View
                        key={row.key}
                        style={{ height: ROW_HEIGHT }}
                        className="justify-center border-t border-border"
                      >
                        <Text numberOfLines={1}>{row.getValue(car, language)}</Text>
                      </View>
                    ))}
                  </View>
                ))}
              </View>
            </ScrollView>

            {cars.length < 3 && (
              <View className="items-center gap-2 border-t border-border pt-3">
                <GitCompare size={20} color={mutedColor} />
                <Text variant="caption" className="text-center">
                  {t('compare.addMore')}
                </Text>
                <Button
                  variant="outline"
                  label={t('home.quickActions.explore')}
                  onPress={() => router.push('/(customer)/(tabs)/search')}
                />
              </View>
            )}
          </View>
        )}
      </QueryBoundary>
    </Screen>
  );
}
