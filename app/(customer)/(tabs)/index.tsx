import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { Compass, FileText, Heart, Scale } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { CarCard } from '@/components/cars/car-card';
import { BrandCard } from '@/components/catalog/brand-card';
import { NotificationBell } from '@/components/common/notification-bell';
import { QuerySection } from '@/components/common/query-section';
import { Screen } from '@/components/common/screen';
import { LocationSelector } from '@/components/home/location-selector';
import { ShowroomCard } from '@/components/showrooms/showroom-card';
import { Avatar } from '@/components/ui/avatar';
import { Carousel } from '@/components/ui/carousel';
import { SearchBar } from '@/components/ui/search-bar';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import {
  useFeaturedCars,
  useNearbyShowrooms,
  useNewArrivals,
  usePopularBrands,
  usePromotions,
  useRecentlyViewedCars,
  useRecommendedCars,
} from '@/features/home/useHome';
import { useThemeColor } from '@/hooks/useThemeColor';
import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import { getAvatarUrl } from '@/lib/storage';
import { useLocationStore } from '@/stores/locationStore';
import { useRecentlyViewedStore } from '@/stores/recentlyViewedStore';
import type { Promotion } from '@/types/promotion';

interface QuickAction {
  key: string;
  label: string;
  icon: typeof Compass;
  onPress: () => void;
}

/**
 * The full Home rebuild (Prompt 31 phase C): header (location/bell/avatar),
 * search entry point, hero promotions, quick actions, and six independently
 * loading/erroring feed sections. Each section is its own query/QueryBoundary
 * (via QuerySection) so a single slow or failing section never blocks the
 * rest of the screen -- see QuerySection's own header comment for why an
 * empty section hides itself instead of showing an empty-state box.
 */
export default function CustomerHomeScreen() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const primaryForeground = useThemeColor('primaryForeground');
  const secondaryForeground = useThemeColor('secondaryForeground');
  const primary = useThemeColor('primary');
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries({ queryKey: queryKeys.home.all() });
    setRefreshing(false);
  };

  const governorate = useLocationStore((state) => state.governorate);
  const setGovernorate = useLocationStore((state) => state.setGovernorate);
  const recentEntries = useRecentlyViewedStore((state) => state.entries);
  const clearRecentlyViewed = useRecentlyViewedStore((state) => state.clear);

  const promotionsQuery = usePromotions();
  const popularBrandsQuery = usePopularBrands();
  const featuredQuery = useFeaturedCars();
  const newArrivalsQuery = useNewArrivals();
  const nearbyShowroomsQuery = useNearbyShowrooms(governorate);

  const recentBrandIds = [...new Set(recentEntries.map((entry) => entry.brandId))].slice(0, 5);
  const recommendedQuery = useRecommendedCars(governorate, recentBrandIds);

  const recentCarIds = recentEntries.map((entry) => entry.carId);
  const recentlyViewedQuery = useRecentlyViewedCars(recentCarIds);

  const quickActions: QuickAction[] = [
    {
      key: 'explore',
      label: t('home.quickActions.explore'),
      icon: Compass,
      onPress: () => router.push('/(customer)/(tabs)/search'),
    },
    {
      key: 'requestCar',
      label: t('home.quickActions.requestCar'),
      icon: FileText,
      onPress: () => router.push('/(customer)/requests/create'),
    },
    {
      key: 'favorites',
      label: t('home.quickActions.favorites'),
      icon: Heart,
      onPress: () => router.push('/(customer)/(tabs)/favorites'),
    },
    {
      key: 'compare',
      label: t('home.quickActions.compare'),
      icon: Scale,
      onPress: () => router.push('/(customer)/compare'),
    },
  ];

  const handlePromotionPress = (promotion: Promotion) => {
    switch (promotion.target_type) {
      case 'CAR':
        if (promotion.target_id) router.push(`/(customer)/cars/${promotion.target_id}`);
        return;
      case 'SHOWROOM':
        if (promotion.target_id) router.push(`/(customer)/showrooms/${promotion.target_id}`);
        return;
      case 'URL':
        if (promotion.target_url) void Linking.openURL(promotion.target_url);
        return;
      case 'BRAND':
      case 'NONE':
      default:
        // No brand-filtered Explore route yet, and NONE is purely
        // informational -- nothing to navigate to.
        return;
    }
  };

  const activePromotions =
    promotionsQuery.data && promotionsQuery.data.length > 0 ? promotionsQuery.data : null;

  return (
    <Screen edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerClassName="gap-6 pb-10"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            tintColor={primary}
          />
        }
      >
        <View className="flex-row items-center justify-between py-3">
          <LocationSelector value={governorate} onChange={setGovernorate} />
          <View className="flex-row items-center gap-4">
            <NotificationBell />
            <Pressable
              onPress={() => router.push('/(customer)/(tabs)/profile')}
              accessibilityRole="button"
              accessibilityLabel={t('nav.profile')}
            >
              <Avatar uri={getAvatarUrl(profile?.avatar_url)} name={profile?.full_name} size={36} />
            </Pressable>
          </View>
        </View>

        <SearchBar
          placeholder={t('home.searchPlaceholder')}
          onPress={() => router.push('/(customer)/(tabs)/search')}
        />

        <View className="-mx-4">
          {activePromotions ? (
            <Carousel
              data={activePromotions}
              keyExtractor={(promotion) => promotion.id}
              autoPlayInterval={6000}
              renderItem={(promotion) => (
                <Pressable
                  onPress={() => handlePromotionPress(promotion)}
                  className="aspect-[16/9] w-full overflow-hidden bg-muted"
                  accessibilityRole="button"
                  accessibilityLabel={promotion.title}
                >
                  <Image
                    source={{ uri: promotion.image_url }}
                    style={{ flex: 1 }}
                    contentFit="cover"
                  />
                  <View className="absolute inset-0 justify-end bg-black/30 p-4">
                    <Text variant="title" className="text-white">
                      {promotion.title}
                    </Text>
                    {promotion.description && (
                      <Text className="text-white/90">{promotion.description}</Text>
                    )}
                  </View>
                </Pressable>
              )}
            />
          ) : (
            <View className="aspect-[16/9] w-full items-center justify-center gap-1 bg-primary p-6">
              <Text variant="title" className="text-center" style={{ color: primaryForeground }}>
                {t('app.name')}
              </Text>
              <Text className="text-center" style={{ color: primaryForeground }}>
                {t('app.tagline')}
              </Text>
            </View>
          )}
        </View>

        <View className="flex-row justify-between">
          {quickActions.map((action) => (
            <Pressable
              key={action.key}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              className="w-16 items-center gap-1.5"
            >
              <View className="h-12 w-12 items-center justify-center rounded-full bg-secondary">
                <action.icon size={20} color={secondaryForeground} />
              </View>
              <Text variant="caption" className="text-center" numberOfLines={1}>
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <QuerySection
          title={t('home.sections.popularBrands')}
          query={popularBrandsQuery}
          keyExtractor={(brand) => brand.brand_id}
          renderItem={(brand) => (
            <BrandCard
              brand={{
                id: brand.brand_id,
                name: brand.name,
                slug: brand.slug,
                logo_url: brand.logo_url,
              }}
            />
          )}
        />

        <QuerySection
          title={t('home.sections.featured')}
          query={featuredQuery}
          keyExtractor={(car) => car.id}
          renderItem={(car) => (
            <View className="w-44">
              <CarCard
                car={car}
                coverImageUrl={car.coverImageUrl}
                onPress={() => router.push(`/(customer)/cars/${car.id}`)}
              />
            </View>
          )}
        />

        <QuerySection
          title={t('home.sections.newArrivals')}
          query={newArrivalsQuery}
          keyExtractor={(car) => car.id}
          renderItem={(car) => (
            <View className="w-44">
              <CarCard
                car={car}
                coverImageUrl={car.coverImageUrl}
                onPress={() => router.push(`/(customer)/cars/${car.id}`)}
              />
            </View>
          )}
        />

        <QuerySection
          title={t('home.sections.nearbyShowrooms')}
          query={nearbyShowroomsQuery}
          keyExtractor={(showroom) => showroom.id}
          renderItem={(showroom) => (
            <View className="w-64">
              <ShowroomCard
                showroom={showroom}
                onPress={() => router.push(`/(customer)/showrooms/${showroom.id}`)}
              />
            </View>
          )}
        />

        <QuerySection
          title={t('home.sections.recommended')}
          query={recommendedQuery}
          keyExtractor={(car) => car.id}
          renderItem={(car) => (
            <View className="w-44">
              <CarCard
                car={car}
                coverImageUrl={car.coverImageUrl}
                onPress={() => router.push(`/(customer)/cars/${car.id}`)}
              />
            </View>
          )}
        />

        {recentEntries.length > 0 && (
          <QuerySection
            title={t('home.sections.recentlyViewed')}
            headerRight={
              <Pressable onPress={clearRecentlyViewed} accessibilityRole="button">
                <Text variant="caption" className="text-primary">
                  {t('home.clearHistory')}
                </Text>
              </Pressable>
            }
            query={recentlyViewedQuery}
            keyExtractor={(car) => car.id}
            renderItem={(car) => (
              <View className="w-44">
                <CarCard
                  car={car}
                  coverImageUrl={car.coverImageUrl}
                  onPress={() => router.push(`/(customer)/cars/${car.id}`)}
                />
              </View>
            )}
          />
        )}
      </ScrollView>
    </Screen>
  );
}
