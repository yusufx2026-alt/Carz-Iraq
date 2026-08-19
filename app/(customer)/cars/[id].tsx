import { Stack, router, useLocalSearchParams } from 'expo-router';
import { Heart, MapPin, Scale, Share2 } from 'lucide-react-native';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Share, View } from 'react-native';

import { CarCard } from '@/components/cars/car-card';
import { VehicleGallery } from '@/components/cars/vehicle-gallery';
import { QueryBoundary } from '@/components/common/query-boundary';
import { QuerySection } from '@/components/common/query-section';
import { Screen } from '@/components/common/screen';
import { DealerCard } from '@/components/showrooms/dealer-card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { PriceBadge } from '@/components/ui/price-badge';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/ui/status-badge';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useCar, useSimilarCars } from '@/features/cars/useCars';
import {
  useAddToComparison,
  useIsInComparison,
  useRemoveFromComparison,
} from '@/features/comparisons/useComparisons';
import {
  useAddFavorite,
  useIsFavorited,
  useRemoveFavorite,
} from '@/features/favorites/useFavorites';
import { useGetOrCreateConversation } from '@/features/messages/useConversation';
import { useThemeColor } from '@/hooks/useThemeColor';
import type { CarDetail } from '@/services/cars.service';
import { useLocaleStore } from '@/stores/localeStore';
import { useRecentlyViewedStore } from '@/stores/recentlyViewedStore';
import { formatNumber } from '@/utils/currency';
import { toAppError } from '@/utils/errors';

function IconButton({
  icon: Icon,
  active,
  onPress,
  color,
  activeColor,
  accessibilityLabel,
}: {
  icon: typeof Heart;
  active?: boolean;
  onPress: () => void;
  color: string;
  activeColor: string;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected: !!active }}
      className="rounded-full bg-black/60 p-2.5"
    >
      <Icon size={18} color={active ? activeColor : color} fill={active ? activeColor : 'none'} />
    </Pressable>
  );
}

export default function CarDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { userId } = useAuth();
  const carQuery = useCar(id);
  const language = useLocaleStore((state) => state.language);
  const recordView = useRecentlyViewedStore((state) => state.recordView);
  const white = useThemeColor('primaryForeground');
  const destructive = useThemeColor('destructive');
  const mutedColor = useThemeColor('mutedForeground');

  const isFavoritedQuery = useIsFavorited(userId, id);
  const addFavorite = useAddFavorite();
  const removeFavorite = useRemoveFavorite();
  const isInComparisonQuery = useIsInComparison(userId, id);
  const addToComparison = useAddToComparison();
  const removeFromComparison = useRemoveFromComparison();
  const contactDealer = useGetOrCreateConversation();
  const similarQuery = useSimilarCars(carQuery.data);

  // Home's "Recently Viewed" section (Prompt 31 phase C) reads this local,
  // on-device history -- recorded here rather than server-side since it's
  // pure client personalization state, not something other roles/devices
  // need to see.
  useEffect(() => {
    if (carQuery.data) recordView(carQuery.data.id, carQuery.data.brand_id);
  }, [carQuery.data, recordView]);

  const toggleFavorite = () => {
    if (!userId) return;
    if (isFavoritedQuery.data) {
      removeFavorite.mutate({ profileId: userId, carId: id });
    } else {
      addFavorite.mutate({ profileId: userId, carId: id });
    }
  };

  const toggleComparison = () => {
    if (!userId) return;
    if (isInComparisonQuery.data) {
      removeFromComparison.mutate({ profileId: userId, carId: id });
    } else {
      addToComparison.mutate(
        { profileId: userId, carId: id },
        { onError: (error) => toast.error(t('errors.title'), toAppError(error).message) },
      );
    }
  };

  const share = (car: CarDetail) => {
    void Share.share({ message: `${car.title} -- ${t('app.name')}` });
  };

  const messageDealer = (car: CarDetail) => {
    if (!userId) return;
    contactDealer.mutate(
      { customerId: userId, showroomId: car.showroom_id, carId: car.id },
      {
        onSuccess: (conversation) => router.push(`/(customer)/conversations/${conversation.id}`),
        onError: (error) => toast.error(t('errors.title'), toAppError(error).message),
      },
    );
  };

  return (
    <Screen edges={['bottom']}>
      <QueryBoundary query={carQuery}>
        {(car) => {
          const isUnavailableForBooking = car.status === 'SOLD' || car.status === 'RESERVED';

          return (
            <>
              <Stack.Screen options={{ headerShown: true, title: car.title }} />
              <ScrollView className="flex-1" contentContainerClassName="gap-4 pb-6">
                <VehicleGallery
                  images={car.images}
                  overlayActions={
                    <>
                      <IconButton
                        icon={Heart}
                        active={!!isFavoritedQuery.data}
                        onPress={toggleFavorite}
                        color={white}
                        activeColor={destructive}
                        accessibilityLabel={t('car.actions.favorite')}
                      />
                      <IconButton
                        icon={Scale}
                        active={!!isInComparisonQuery.data}
                        onPress={toggleComparison}
                        color={white}
                        activeColor={white}
                        accessibilityLabel={t('car.actions.compare')}
                      />
                      <IconButton
                        icon={Share2}
                        onPress={() => share(car)}
                        color={white}
                        activeColor={white}
                        accessibilityLabel={t('common.share')}
                      />
                    </>
                  }
                />

                <View className="gap-1">
                  <View className="flex-row items-start justify-between gap-2">
                    <Text variant="title" className="flex-1">
                      {car.title}
                    </Text>
                    <StatusBadge domain="listing" status={car.status} />
                  </View>
                  <PriceBadge
                    amount={car.price_amount}
                    currency={car.price_currency}
                    variant="secondary"
                    className="self-start"
                  />
                </View>

                <View className="flex-row flex-wrap gap-2">
                  <Badge variant="secondary" label={String(car.year)} />
                  <Badge
                    variant="secondary"
                    label={`${formatNumber(car.mileage_km, language)} km`}
                  />
                  {car.transmission && (
                    <Badge variant="secondary" label={t(`transmissionTypes.${car.transmission}`)} />
                  )}
                  {car.fuel_type && (
                    <Badge variant="secondary" label={t(`fuelTypes.${car.fuel_type}`)} />
                  )}
                  {car.body_type && (
                    <Badge variant="secondary" label={t(`bodyTypes.${car.body_type}`)} />
                  )}
                  <Badge variant="secondary" label={t(`car.condition_.${car.condition}`)} />
                </View>

                {car.description && (
                  <>
                    <Separator />
                    <Text>{car.description}</Text>
                  </>
                )}

                {car.features.length > 0 && (
                  <>
                    <Separator />
                    <View className="gap-2">
                      <Text variant="heading">{t('car.features')}</Text>
                      <View className="flex-row flex-wrap gap-2">
                        {car.features.map((feature) => (
                          <Badge
                            key={feature.id}
                            variant="outline"
                            label={language === 'ar' ? feature.name_ar : feature.name_en}
                          />
                        ))}
                      </View>
                    </View>
                  </>
                )}

                <Separator />
                <DealerCard
                  showroom={car.showroom}
                  verificationStatus={car.dealerVerificationStatus}
                  onViewShowroom={() => router.push(`/(customer)/showrooms/${car.showroom.id}`)}
                  onMessage={() => messageDealer(car)}
                />

                {car.branch && (
                  <View className="flex-row items-center gap-2">
                    <MapPin size={16} color={mutedColor} />
                    <Text variant="caption">
                      {t(`governorates.${car.branch.governorate}`, car.branch.governorate)}
                      {' -- '}
                      {car.branch.address_line}
                    </Text>
                  </View>
                )}

                <Separator />
                <QuerySection
                  title={t('car.similarVehicles')}
                  query={similarQuery}
                  keyExtractor={(similarCar) => similarCar.id}
                  renderItem={(similarCar) => (
                    <View className="w-44">
                      <CarCard
                        car={similarCar}
                        coverImageUrl={similarCar.coverImageUrl}
                        onPress={() => router.push(`/(customer)/cars/${similarCar.id}`)}
                      />
                    </View>
                  )}
                />
              </ScrollView>

              <View className="flex-row gap-3 border-t border-border pt-3">
                <Button
                  variant="outline"
                  label={t('carRequest.actions.contactDealer')}
                  onPress={() => messageDealer(car)}
                  loading={contactDealer.isPending}
                  className="flex-1"
                />
                <Button
                  label={t('appointment.book')}
                  onPress={() =>
                    router.push({
                      pathname: '/(customer)/appointments/book',
                      params: { carId: car.id },
                    })
                  }
                  disabled={isUnavailableForBooking}
                  className="flex-1"
                />
              </View>
            </>
          );
        }}
      </QueryBoundary>
    </Screen>
  );
}
