import { Image } from 'expo-image';
import { Stack, router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeftRight,
  Car,
  Check,
  Fuel,
  Gauge,
  GitCompare,
  MapPin,
  Plus,
  X,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Text } from '@/components/ui/text';
import { useCar, useCars } from '@/features/cars/useCars';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import { useLocaleStore } from '@/stores/localeStore';
import type { CarWithMedia } from '@/types/car';
import { formatCurrency, formatNumber } from '@/utils/currency';

export default function CompareCarsScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ car1?: string; car2?: string }>();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');

  const [carId1, setCarId1] = useState<string | null>(params.car1 ?? null);
  const [carId2, setCarId2] = useState<string | null>(params.car2 ?? null);
  const [selectorSlot, setSelectorSlot] = useState<1 | 2 | null>(null);

  const car1Query = useCar(carId1 ?? '');
  const car2Query = useCar(carId2 ?? '');
  const carsCatalogQuery = useCars({ limit: 30 });

  const car1 = car1Query.data;
  const car2 = car2Query.data;
  const availableCars = carsCatalogQuery.data?.cars ?? [];

  const handleSelectCar = (car: CarWithMedia) => {
    if (selectorSlot === 1) {
      setCarId1(car.id);
    } else if (selectorSlot === 2) {
      setCarId2(car.id);
    }
    setSelectorSlot(null);
  };

  const getCarImageUrl = (car?: CarWithMedia | null) => {
    if (!car) return null;
    const cover = car.images?.find((img) => img.is_cover)?.storage_path || car.images?.[0]?.storage_path;
    return cover ? getPublicUrl('car-images', cover) : 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=600';
  };

  return (
    <Screen edges={['bottom']}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: t('nav.compare'),
        }}
      />

      <ScrollView showsVerticalScrollIndicator={false} contentContainerClassName="p-4 gap-4 pb-16">
        {/* Vehicles Header Comparison Slots */}
        <View className="flex-row gap-3">
          {/* Slot 1 */}
          <Card className="flex-1 p-3 items-center min-h-[160px] justify-between">
            {car1 ? (
              <View className="items-center w-full gap-1.5">
                <TouchableOpacity
                  onPress={() => setCarId1(null)}
                  className="self-end p-1"
                >
                  <X size={14} color={mutedColor} />
                </TouchableOpacity>
                <Image
                  source={{ uri: getCarImageUrl(car1) ?? '' }}
                  style={{ width: '100%', height: 70, borderRadius: 8 }}
                  contentFit="cover"
                />
                <Text className="font-bold text-xs text-center" numberOfLines={2}>
                  {car1.title}
                </Text>
                <Text className="text-primary font-bold text-xs">
                  {formatCurrency(car1.price_amount, car1.price_currency, language)}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setSelectorSlot(1)}
                className="flex-1 items-center justify-center gap-2 py-6 w-full"
              >
                <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Plus size={20} color={primaryColor} />
                </View>
                <Text className="text-xs font-semibold text-primary">Select Vehicle 1</Text>
              </TouchableOpacity>
            )}
          </Card>

          {/* Slot 2 */}
          <Card className="flex-1 p-3 items-center min-h-[160px] justify-between">
            {car2 ? (
              <View className="items-center w-full gap-1.5">
                <TouchableOpacity
                  onPress={() => setCarId2(null)}
                  className="self-end p-1"
                >
                  <X size={14} color={mutedColor} />
                </TouchableOpacity>
                <Image
                  source={{ uri: getCarImageUrl(car2) ?? '' }}
                  style={{ width: '100%', height: 70, borderRadius: 8 }}
                  contentFit="cover"
                />
                <Text className="font-bold text-xs text-center" numberOfLines={2}>
                  {car2.title}
                </Text>
                <Text className="text-primary font-bold text-xs">
                  {formatCurrency(car2.price_amount, car2.price_currency, language)}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => setSelectorSlot(2)}
                className="flex-1 items-center justify-center gap-2 py-6 w-full"
              >
                <View className="h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                  <Plus size={20} color={primaryColor} />
                </View>
                <Text className="text-xs font-semibold text-primary">Select Vehicle 2</Text>
              </TouchableOpacity>
            )}
          </Card>
        </View>

        {/* Side-by-Side Specs Table */}
        {car1 && car2 ? (
          <Card className="p-4 gap-3">
            <Text variant="heading" className="font-bold">Specifications Matrix</Text>

            {[
              {
                label: 'Price',
                val1: formatCurrency(car1.price_amount, car1.price_currency, language),
                val2: formatCurrency(car2.price_amount, car2.price_currency, language),
              },
              {
                label: 'Year',
                val1: String(car1.year),
                val2: String(car2.year),
              },
              {
                label: 'Mileage',
                val1: `${formatNumber(car1.mileage_km, language)} km`,
                val2: `${formatNumber(car2.mileage_km, language)} km`,
              },
              {
                label: 'Body Type',
                val1: car1.body_type,
                val2: car2.body_type,
              },
              {
                label: 'Fuel Type',
                val1: car1.fuel_type,
                val2: car2.fuel_type,
              },
              {
                label: 'Transmission',
                val1: car1.transmission,
                val2: car2.transmission,
              },
              {
                label: 'Drivetrain',
                val1: car1.drivetrain ?? 'AWD',
                val2: car2.drivetrain ?? 'AWD',
              },
              {
                label: 'Condition',
                val1: car1.condition,
                val2: car2.condition,
              },
              {
                label: 'Location',
                val1: car1.governorate ?? 'Iraq',
                val2: car2.governorate ?? 'Iraq',
              },
            ].map((row, index) => (
              <View
                key={row.label}
                className={`py-2.5 px-2 rounded-lg flex-row items-center justify-between ${
                  index % 2 === 0 ? 'bg-muted/30' : ''
                }`}
              >
                <Text className="flex-1 font-semibold text-xs text-foreground" numberOfLines={1}>
                  {row.val1}
                </Text>
                <Text className="w-24 text-center text-xs font-bold text-muted-foreground">
                  {row.label}
                </Text>
                <Text className="flex-1 text-right font-semibold text-xs text-foreground" numberOfLines={1}>
                  {row.val2}
                </Text>
              </View>
            ))}

            {/* Quick Action Links */}
            <View className="flex-row gap-3 mt-3">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                label="View Vehicle 1"
                onPress={() => router.push(`/(customer)/cars/${car1.id}`)}
              />
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                label="View Vehicle 2"
                onPress={() => router.push(`/(customer)/cars/${car2.id}`)}
              />
            </View>
          </Card>
        ) : (
          <Card className="p-8 items-center justify-center gap-2">
            <ArrowLeftRight size={32} color={mutedColor} />
            <Text className="font-bold text-base text-foreground mt-1">Select Two Vehicles</Text>
            <Text variant="caption" className="text-center">
              Choose two vehicles to compare prices, performance specs, fuel economy, and condition.
            </Text>
          </Card>
        )}
      </ScrollView>

      {/* Select Vehicle Modal */}
      <Modal visible={selectorSlot !== null} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="h-[80%] rounded-t-3xl bg-card p-5 gap-3">
            <View className="flex-row items-center justify-between border-b border-border pb-3">
              <Text variant="title" className="font-bold">Choose a Vehicle to Compare</Text>
              <Button size="sm" variant="ghost" label="Close" onPress={() => setSelectorSlot(null)} />
            </View>

            <FlatList
              data={availableCars}
              keyExtractor={(item) => item.id}
              contentContainerClassName="gap-2.5 pb-8"
              renderItem={({ item }) => {
                const coverUrl = getCarImageUrl(item);
                return (
                  <Pressable onPress={() => handleSelectCar(item)}>
                    <Card className="p-2.5 flex-row items-center gap-3">
                      {coverUrl && (
                        <Image source={{ uri: coverUrl }} style={{ width: 60, height: 45, borderRadius: 6 }} contentFit="cover" />
                      )}
                      <View className="flex-1">
                        <Text className="font-bold text-sm" numberOfLines={1}>{item.title}</Text>
                        <Text className="text-primary font-bold text-xs">
                          {formatCurrency(item.price_amount, item.price_currency, language)}
                        </Text>
                      </View>
                      <Plus size={18} color={primaryColor} />
                    </Card>
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </Screen>
  );
}
