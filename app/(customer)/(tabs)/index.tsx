import { router } from 'expo-router';
import { Compass, FileText, Heart } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';

import { CarCard } from '@/components/cars/car-card';
import { BrandCard } from '@/components/catalog/brand-card';
import { NotificationBell } from '@/components/common/notification-bell';
import { QuerySection } from '@/components/common/query-section';
import { Screen } from '@/components/common/screen';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { LocationSelector } from '@/components/home/location-selector';
import { ShowroomCard } from '@/components/showrooms/showroom-card';
import { Avatar } from '@/components/ui/avatar';
import { DisclosureChevron } from '@/components/ui/disclosure-chevron';
import { SearchBar } from '@/components/ui/search-bar';
import { Text } from '@/components/ui/text';
import { useAuth } from '@/features/auth/useAuth';
import {
  useBestCars,
  useFeaturedCars,
  useNearbyShowrooms,
  useNewArrivals,
  usePopularBrands,
  useRecentlyViewedCars,
  useRecommendedCars,
  useVipCars,
} from '@/features/home/useHome';
import { useThemeColor } from '@/hooks/useThemeColor';
import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import { getAvatarUrl } from '@/lib/storage';
import { useFiltersStore } from '@/stores/filtersStore';
import { useLocationStore } from '@/stores/locationStore';
import { useRecentlyViewedStore } from '@/stores/recentlyViewedStore';

interface QuickAction {
  key: string;
  label: string;
  icon: typeof Compass;
  onPress: () => void;
}

function ViewAllLink({
  label,
  color,
  onPress,
}: {
  label: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="flex-row items-center gap-0.5"
    >
      <Text variant="caption" className="font-bold text-primary">
        {label}
      </Text>
      <DisclosureChevron size={14} color={color} />
    </Pressable>
  );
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
  const resetFilters = useFiltersStore((state) => state.resetFilters);
  const setFilter = useFiltersStore((state) => state.setFilter);

  const openBrand = (brandId: string) => {
    resetFilters();
    setFilter('brandId', brandId);
    router.push('/(customer)/(tabs)/search');
  };

  const popularBrandsQuery = usePopularBrands();
  const vipQuery = useVipCars();
  const bestQuery = useBestCars();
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
  ];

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
          <HeroCarousel />
        </View>

        <View className="flex-row gap-3">
          {quickActions.map((action) => (
            <Pressable
              key={action.key}
              onPress={action.onPress}
              accessibilityRole="button"
              accessibilityLabel={action.label}
              className="flex-1 items-center gap-2 rounded-2xl border border-border bg-card px-2 py-4"
            >
              <View className="h-11 w-11 items-center justify-center rounded-full bg-primary/10">
                <action.icon size={22} color={primary} />
              </View>
              <Text variant="caption" className="text-center font-semibold" numberOfLines={1}>
                {action.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <QuerySection
          title={t('home.sections.popularBrands')}
          query={popularBrandsQuery}
          headerRight={
            <ViewAllLink
              label={t('common.viewAll')}
              color={primary}
              onPress={() => router.push('/(customer)/(tabs)/search')}
            />
          }
          keyExtractor={(brand) => brand.brand_id}
          renderItem={(brand) => (
            <BrandCard
              brand={{
                id: brand.brand_id,
                name: brand.name,
                slug: brand.slug,
                logo_url: brand.logo_url,
              }}
              onPress={() => openBrand(brand.brand_id)}
            />
          )}
        />

        <QuerySection
          title={t('home.sections.vip')}
          query={vipQuery}
          headerRight={
            <ViewAllLink
              label={t('common.viewAll')}
              color={primary}
              onPress={() => router.push('/(customer)/(tabs)/search')}
            />
          }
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
          title={t('home.sections.best')}
          query={bestQuery}
          headerRight={
            <ViewAllLink
              label={t('common.viewAll')}
              color={primary}
              onPress={() => router.push('/(customer)/(tabs)/search')}
            />
          }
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
          title={t('home.sections.featured')}
          query={featuredQuery}
          headerRight={
            <ViewAllLink
              label={t('common.viewAll')}
              color={primary}
              onPress={() => router.push('/(customer)/(tabs)/search')}
            />
          }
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
          headerRight={
            <ViewAllLink
              label={t('common.viewAll')}
              color={primary}
              onPress={() => router.push('/(customer)/(tabs)/search')}
            />
          }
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
          headerRight={
            <ViewAllLink
              label={t('common.viewAll')}
              color={primary}
              onPress={() => router.push('/(customer)/(tabs)/search')}
            />
          }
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