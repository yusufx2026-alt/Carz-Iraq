<<<<<<< HEAD
import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  Car,
  ChevronRight,
  Compass,
  Fuel,
  Gauge,
  Heart,
  MapPin,
  Sparkles,
  Trash2,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useMyFavorites, useToggleFavorite } from '@/features/favorites/useFavorites';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import { useGuestStore } from '@/stores/guestStore';
import { useLocaleStore } from '@/stores/localeStore';
import type { CarWithMedia } from '@/types/car';
import { formatCurrency, formatNumber } from '@/utils/currency';
=======
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, RefreshControl, View } from 'react-native';

import { CarCard } from '@/components/cars/car-card';
import { QueryBoundary } from '@/components/common/query-boundary';
import { Screen } from '@/components/common/screen';
import { useAuth } from '@/features/auth/useAuth';
import { useFavoriteCars } from '@/features/favorites/useFavorites';
import { useThemeColor } from '@/hooks/useThemeColor';
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

export default function CustomerFavoritesTabScreen() {
  const { t } = useTranslation();
<<<<<<< HEAD
  const { userId, isGuest } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');
  const destructiveColor = useThemeColor('destructive');

  const favoritesQuery = useMyFavorites(userId);
  const toggleFavoriteMutation = useToggleFavorite();
  const clearGuestData = useGuestStore((state) => state.clearGuestData);

  const favoriteCars = favoritesQuery.data ?? [];

  const handleRemoveFavorite = (carId: string) => {
    toggleFavoriteMutation.mutate({
      carId,
      profileId: userId ?? undefined,
    });
  };

  return (
    <Screen edges={['top']}>
      {/* Header */}
      <View className="flex-row items-center justify-between px-4 py-3 border-b border-border">
        <View>
          <Text variant="title" className="font-bold">
            {t('nav.favorites', 'Favorites')}
          </Text>
          <Text variant="caption" className="text-muted-foreground">
            {isGuest
              ? 'Saved on this device'
              : `${favoriteCars.length} vehicles in your wishlist`}
          </Text>
        </View>

        {isGuest && favoriteCars.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              clearGuestData();
              toast.info('Cleared', 'Cleared local saved vehicles.');
            }}
            className="flex-row items-center gap-1 px-2.5 py-1.5 rounded-lg bg-destructive/10"
            activeOpacity={0.7}
          >
            <Trash2 size={14} color={destructiveColor} />
            <Text className="text-xs font-semibold text-destructive">Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Content */}
      <View className="flex-1 px-4 pt-3">
        {favoritesQuery.isLoading ? (
          <View className="flex-1 items-center justify-center p-8">
            <ActivityIndicator size="large" color={primaryColor} />
            <Text className="mt-3 text-muted-foreground font-medium">
              {t('common.loading', 'Loading saved cars...')}
            </Text>
          </View>
        ) : favoriteCars.length === 0 ? (
          <EmptyState
            title={t('favorites.emptyTitle', 'No Saved Vehicles Yet')}
            description={
              isGuest
                ? 'Tap the heart icon on any vehicle to save it to this device for quick access.'
                : 'Vehicles you favorite will appear here and sync across all your devices.'
            }
            actionLabel={t('favorites.browseCars', 'Browse Vehicles')}
            onAction={() => router.push('/(customer)/(tabs)/explore')}
          />
        ) : (
          <FlatList
            data={favoriteCars}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerClassName="gap-3 pb-16"
            refreshControl={
              <RefreshControl
                refreshing={favoritesQuery.isRefetching}
                onRefresh={() => favoritesQuery.refetch()}
              />
            }
            renderItem={({ item: car }) => {
              const cover =
                car.images?.find((img) => img.is_cover)?.storage_path ||
                car.images?.[0]?.storage_path;
              const imageUrl = cover
                ? getPublicUrl('car-images', cover)
                : 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=600';

              return (
                <Pressable
                  onPress={() => router.push(`/(customer)/cars/${car.id}`)}
                  className="rounded-2xl bg-card border border-border overflow-hidden shadow-xs"
                >
                  <View className="relative h-44 w-full bg-slate-800">
                    <Image
                      source={{ uri: imageUrl }}
                      style={{ flex: 1 }}
                      contentFit="cover"
                      transition={200}
                    />

                    {/* Condition Badge */}
                    <View className="absolute left-3 top-3">
                      <Badge variant="default" label={car.condition || 'Used'} />
                    </View>

                    {/* Remove from Favorites Button */}
                    <TouchableOpacity
                      onPress={() => handleRemoveFavorite(car.id)}
                      className="absolute right-3 top-3 h-9 w-9 items-center justify-center rounded-full bg-black/60"
                      activeOpacity={0.8}
                    >
                      <Heart size={18} color="#EF4444" fill="#EF4444" />
                    </TouchableOpacity>
                  </View>

                  <View className="p-3.5 gap-2">
                    <View className="flex-row items-center justify-between">
                      <Text className="font-extrabold text-base text-foreground flex-1 pr-2" numberOfLines={1}>
                        {car.year} {car.title}
                      </Text>
                      <Text className="text-primary font-black text-base">
                        {formatCurrency(car.price, car.currency, language)}
                      </Text>
                    </View>

                    {/* Specs Row */}
                    <View className="flex-row items-center gap-3 text-xs text-muted-foreground">
                      <View className="flex-row items-center gap-1">
                        <Gauge size={13} color={mutedColor} />
                        <Text variant="caption">
                          {formatNumber(car.mileage ?? 0, language)} km
                        </Text>
                      </View>

                      <View className="flex-row items-center gap-1">
                        <Fuel size={13} color={mutedColor} />
                        <Text variant="caption">{car.fuel_type || 'Petrol'}</Text>
                      </View>

                      {car.governorate && (
                        <View className="flex-row items-center gap-1">
                          <MapPin size={13} color={mutedColor} />
                          <Text variant="caption">{car.governorate}</Text>
                        </View>
                      )}
                    </View>

                    {/* Showroom info */}
                    {car.showroom && (
                      <View className="flex-row items-center justify-between pt-1 border-t border-border/50">
                        <Text variant="caption" className="font-semibold text-foreground">
                          {car.showroom.name}
                        </Text>
                        <View className="flex-row items-center gap-1">
                          <Text variant="caption" className="text-primary font-bold">
                            View Details
                          </Text>
                          <ChevronRight size={12} color={primaryColor} />
                        </View>
                      </View>
                    )}
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </View>
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    </Screen>
  );
}
