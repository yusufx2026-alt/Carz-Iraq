import { Image } from 'expo-image';
<<<<<<< HEAD
import { router } from 'expo-router';
import {
  Bell,
  Calendar,
  ChevronRight,
  Fuel,
  Gauge,
  GitCompare,
  Heart,
  MapPin,
  MessageCircle,
  Search,
  ShieldCheck,
  Sparkles,
  Store,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  TouchableOpacity,
  View,
} from 'react-native';

import { GuestBanner } from '@/components/common/GuestBanner';
import { HeroCarousel } from '@/components/home/HeroCarousel';
import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useCars } from '@/features/cars/useCars';
import {
  useIsFavorite,
  useToggleFavorite,
} from '@/features/favorites/useFavorites';
import { useUnreadNotificationsCount } from '@/features/notifications/useNotifications';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import { useAuthModalStore } from '@/stores/authModalStore';
import { useLocaleStore } from '@/stores/localeStore';
import type { CarWithMedia } from '@/types/car';
import { formatCurrency, formatNumber } from '@/utils/currency';

const { width } = Dimensions.get('window');

const POPULAR_BRANDS = [
  { id: 'b1', name: 'Toyota', logo: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=160' },
  { id: 'b2', name: 'Hyundai', logo: 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=160' },
  { id: 'b3', name: 'Kia', logo: 'https://images.unsplash.com/photo-1617788138017-80ad40651399?w=160' },
  { id: 'b4', name: 'Mercedes', logo: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=160' },
  { id: 'b5', name: 'BMW', logo: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=160' },
  { id: 'b6', name: 'Nissan', logo: 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=160' },
  { id: 'b7', name: 'MG', logo: 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=160' },
];

const BODY_TYPES = [
  { id: 'SUV', name: 'SUV / 4x4', icon: '🚙' },
  { id: 'SEDAN', name: 'Sedan', icon: '🚗' },
  { id: 'CROSSOVER', name: 'Crossover', icon: '🚘' },
  { id: 'PICKUP', name: 'Pickup Truck', icon: '🛻' },
  { id: 'COUPE', name: 'Coupe', icon: '🏎️' },
  { id: 'HATCHBACK', name: 'Hatchback', icon: '🚐' },
];

const NEARBY_SHOWROOMS = [
  {
    id: 's1',
    name: 'Al-Mansour Luxury Motors',
    city: 'Baghdad',
    rating: 4.9,
    carsCount: 42,
    image: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=300',
  },
  {
    id: 's2',
    name: 'Erbil Royal Cars',
    city: 'Erbil',
    rating: 4.8,
    carsCount: 68,
    image: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=300',
  },
  {
    id: 's3',
    name: 'Basra Star Motors',
    city: 'Basra',
    rating: 4.7,
    carsCount: 31,
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=300',
  },
];

const IRAQ_CITIES = [
  'Baghdad',
  'Erbil',
  'Basra',
  'Sulaymaniyah',
  'Duhok',
  'Kirkuk',
  'Najaf',
  'Karbala',
];

export default function CustomerHomeScreen() {
  const { t } = useTranslation();
  const { userId, isGuest } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');
  const destructiveColor = useThemeColor('destructive');

  const [selectedCity, setSelectedCity] = useState('Baghdad');
  const [cityPickerVisible, setCityPickerVisible] = useState(false);

  // Queries
  const carsQuery = useCars({ limit: 20 });
  const favoritesQuery = useMyFavorites(userId);
  const toggleFavoriteMutation = useToggleFavorite();
  const contactDealerMutation = useGetOrCreateConversation();
  const unreadNotificationsQuery = useUnreadNotificationsCount(userId);

  const favoriteIds = new Set((favoritesQuery.data ?? []).map((c) => c.id));
  const vehicles = carsQuery.data ?? [];
  const featuredVehicles = vehicles.filter((v) => v.is_featured).length > 0
    ? vehicles.filter((v) => v.is_featured)
    : vehicles.slice(0, 5);
  const newArrivals = vehicles.slice(0, 6);
  const recommendedVehicles = vehicles.slice(2, 8);
  const popularVehicles = vehicles.slice(0, 8);

  const handleToggleFavorite = (carId: string) => {
    const isFav = favoriteIds.has(carId);
    toggleFavoriteMutation.mutate(
      {
        profileId: userId,
        carId,
        currentlyFavorite: isFav,
      },
      {
        onSuccess: (newFavState) => {
          if (!userId) {
            toast.success(
              newFavState ? 'Saved to Device' : 'Removed from Saved',
              newFavState
                ? 'Saved locally to your device. Sign in anytime to sync across devices.'
                : 'Vehicle removed from your saved list.',
            );
          }
        },
      },
    );
  };

  const handleMessageDealer = (showroomId: string, carId: string) => {
    if (!userId) {
      useAuthModalStore.getState().openAuthModal({
        title: 'Message Dealer',
        description: 'Sign in to start a direct chat with this showroom.',
        actionName: 'message_dealer',
        onPendingAction: () => {
          handleMessageDealer(showroomId, carId);
        },
      });
      return;
    }
    contactDealerMutation.mutate(
      { customerId: userId, showroomId, carId },
      {
        onSuccess: (conversation) => router.push(`/(customer)/conversations/${conversation.id}`),
        onError: () => toast.error(t('errors.title'), 'Failed to open conversation.'),
      },
    );
  };

  const renderVehicleCard = ({ item }: { item: CarWithMedia }) => {
    const isFav = favoriteIds.has(item.id);
    const coverImage = item.images?.find((img) => img.is_cover)?.storage_path || item.images?.[0]?.storage_path;
    const imageUrl = coverImage
      ? getPublicUrl('car-images', coverImage)
      : 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=600';

    return (
      <Card className="w-[280px] overflow-hidden p-0 mr-4">
        <Pressable onPress={() => router.push(`/(customer)/cars/${item.id}`)}>
          <View className="relative aspect-[16/10] w-full bg-muted">
            <Image source={{ uri: imageUrl }} style={{ flex: 1 }} contentFit="cover" />
            <TouchableOpacity
              onPress={() => handleToggleFavorite(item.id)}
              className="absolute right-2 top-2 h-8 w-8 items-center justify-center rounded-full bg-black/40"
              activeOpacity={0.7}
            >
              <Heart
                size={18}
                color={isFav ? destructiveColor : '#FFFFFF'}
                fill={isFav ? destructiveColor : 'transparent'}
              />
            </TouchableOpacity>

            {item.is_featured && (
              <View className="absolute left-2 top-2">
                <Badge variant="default" label="Featured" />
              </View>
            )}
          </View>

          <CardContent className="p-3 gap-1.5">
            <View className="flex-row items-center justify-between">
              <Text className="font-semibold text-base" numberOfLines={1}>
                {item.title}
              </Text>
            </View>

            <Text variant="heading" className="text-primary font-bold">
              {formatCurrency(item.price_amount, item.price_currency, language)}
            </Text>

            <View className="flex-row items-center gap-3 pt-1">
              <View className="flex-row items-center gap-1">
                <Gauge size={13} color={mutedColor} />
                <Text variant="caption">{formatNumber(item.mileage_km, language)} km</Text>
              </View>
              <View className="flex-row items-center gap-1">
                <Fuel size={13} color={mutedColor} />
                <Text variant="caption">{item.fuel_type ?? 'Petrol'}</Text>
              </View>
              <Badge variant="secondary" label={String(item.year)} />
            </View>

            {item.showroom && (
              <View className="flex-row items-center gap-1 pt-1">
                <ShieldCheck size={14} color="#16A34A" />
                <Text variant="caption" className="text-muted-foreground font-medium" numberOfLines={1}>
                  {item.showroom.name}
                </Text>
              </View>
            )}

            {/* Card Quick Actions */}
            <View className="flex-row items-center gap-2 pt-2 border-t border-border mt-1">
              <Button
                variant="outline"
                size="sm"
                className="flex-1 h-8"
                label={t('common.details')}
                onPress={() => router.push(`/(customer)/cars/${item.id}`)}
              />
              <Button
                variant="secondary"
                size="sm"
                className="h-8 px-2.5"
                onPress={() => handleMessageDealer(item.showroom_id, item.id)}
              >
                <MessageCircle size={14} color={primaryColor} />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-2"
                onPress={() => router.push('/(customer)/compare')}
              >
                <GitCompare size={14} color={mutedColor} />
              </Button>
            </View>
          </CardContent>
        </Pressable>
      </Card>
    );
  };
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

  return (
    <Screen edges={['top']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
<<<<<<< HEAD
        refreshControl={
          <RefreshControl
            refreshing={carsQuery.isRefetching}
            onRefresh={() => carsQuery.refetch()}
          />
        }
        contentContainerClassName="pb-12"
      >
        {/* Top Header Bar */}
        <View className="flex-row items-center justify-between px-4 py-2">
          <TouchableOpacity
            onPress={() => setCityPickerVisible(true)}
            className="flex-row items-center gap-1.5 rounded-full bg-muted px-3 py-1.5"
            activeOpacity={0.7}
          >
            <MapPin size={16} color={primaryColor} />
            <Text className="font-semibold text-sm">{selectedCity}</Text>
          </TouchableOpacity>

          <View className="flex-row items-center gap-2">
            <TouchableOpacity
              onPress={() => router.push('/(customer)/notifications')}
              className="relative h-10 w-10 items-center justify-center rounded-full bg-muted"
              activeOpacity={0.7}
            >
              <Bell size={20} color={mutedColor} />
              {(unreadNotificationsQuery.data ?? 0) > 0 && (
                <View className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-destructive" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Search Trigger Bar */}
        <View className="px-4 py-2">
          <Pressable
            onPress={() => router.push('/(customer)/(tabs)/explore')}
            className="flex-row items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 shadow-sm"
          >
            <Search size={20} color={mutedColor} />
            <Text className="text-muted-foreground flex-1">
              {t('home.searchPlaceholder')}
            </Text>
          </Pressable>
        </View>

        {/* Guest Onboarding Banner */}
        <GuestBanner />

        {/* Dynamic Hero Carousel */}
        <HeroCarousel />

        {/* Request a Car Banner CTA */}
        <View className="px-4 mt-5">
          <Pressable
            onPress={() => router.push('/(customer)/requests/create')}
            className="flex-row items-center justify-between rounded-xl bg-primary/10 border border-primary/20 p-4"
          >
            <View className="flex-1 pr-3">
              <Text className="font-bold text-primary">{t('carRequest.homeCta.title')}</Text>
              <Text variant="caption">{t('carRequest.homeCta.subtitle')}</Text>
            </View>
            <Button
              size="sm"
              label={t('carRequest.homeCta.action')}
              onPress={() => router.push('/(customer)/requests/create')}
            />
          </Pressable>
        </View>

        {/* Popular Brands */}
        <View className="mt-6">
          <View className="flex-row items-center justify-between px-4 mb-3">
            <Text variant="title" className="font-bold">{t('home.popularBrands')}</Text>
            <Pressable onPress={() => router.push('/(customer)/(tabs)/explore')}>
              <Text variant="caption" className="text-primary font-semibold">{t('common.seeAll')}</Text>
            </Pressable>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-4 gap-3">
            {POPULAR_BRANDS.map((brand) => (
              <TouchableOpacity
                key={brand.id}
                onPress={() => router.push('/(customer)/(tabs)/explore')}
                className="items-center gap-1.5 w-16"
                activeOpacity={0.7}
              >
                <View className="h-14 w-14 items-center justify-center rounded-2xl bg-muted border border-border overflow-hidden">
                  <Image source={{ uri: brand.logo }} style={{ width: 44, height: 44 }} contentFit="contain" />
                </View>
                <Text variant="caption" className="font-semibold text-center" numberOfLines={1}>
                  {brand.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Body Types */}
        <View className="mt-6">
          <View className="flex-row items-center justify-between px-4 mb-3">
            <Text variant="title" className="font-bold">{t('home.bodyTypes')}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-4 gap-2.5">
            {BODY_TYPES.map((bt) => (
              <TouchableOpacity
                key={bt.id}
                onPress={() => router.push('/(customer)/(tabs)/explore')}
                className="flex-row items-center gap-2 rounded-xl bg-card border border-border px-3.5 py-2.5 shadow-sm"
                activeOpacity={0.7}
              >
                <Text className="text-lg">{bt.icon}</Text>
                <Text className="font-semibold text-sm">{bt.name}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Featured Vehicles */}
        <View className="mt-6">
          <View className="flex-row items-center justify-between px-4 mb-3">
            <Text variant="title" className="font-bold">{t('home.featuredVehicles')}</Text>
            <Pressable onPress={() => router.push('/(customer)/(tabs)/explore')}>
              <Text variant="caption" className="text-primary font-semibold">{t('common.seeAll')}</Text>
            </Pressable>
          </View>
          <FlatList
            data={featuredVehicles}
            keyExtractor={(item) => `feat-${item.id}`}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="px-4"
            renderItem={renderVehicleCard}
          />
        </View>

        {/* Nearby Showrooms */}
        <View className="mt-6">
          <View className="flex-row items-center justify-between px-4 mb-3">
            <Text variant="title" className="font-bold">{t('home.nearbyShowrooms')}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="px-4 gap-3">
            {NEARBY_SHOWROOMS.map((showroom) => (
              <Card key={showroom.id} className="w-64 p-3 overflow-hidden">
                <Image source={{ uri: showroom.image }} style={{ width: '100%', height: 100, borderRadius: 8 }} contentFit="cover" />
                <View className="mt-2.5 gap-1">
                  <View className="flex-row items-center justify-between">
                    <Text className="font-bold text-sm flex-1" numberOfLines={1}>{showroom.name}</Text>
                    <Badge variant="secondary" label={`★ ${showroom.rating}`} />
                  </View>
                  <Text variant="caption">{showroom.city} • {showroom.carsCount} cars</Text>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-1"
                    label="View Showroom"
                    onPress={() => router.push(`/(customer)/showrooms/${showroom.id}`)}
                  />
                </View>
              </Card>
            ))}
          </ScrollView>
        </View>

        {/* New Arrivals */}
        <View className="mt-6">
          <View className="flex-row items-center justify-between px-4 mb-3">
            <Text variant="title" className="font-bold">{t('home.newArrivals')}</Text>
            <Pressable onPress={() => router.push('/(customer)/(tabs)/explore')}>
              <Text variant="caption" className="text-primary font-semibold">{t('common.seeAll')}</Text>
            </Pressable>
          </View>
          <FlatList
            data={newArrivals}
            keyExtractor={(item) => `new-${item.id}`}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="px-4"
            renderItem={renderVehicleCard}
          />
        </View>

        {/* Recommended Vehicles */}
        <View className="mt-6">
          <View className="flex-row items-center justify-between px-4 mb-3">
            <Text variant="title" className="font-bold">{t('home.recommended')}</Text>
            <Pressable onPress={() => router.push('/(customer)/(tabs)/explore')}>
              <Text variant="caption" className="text-primary font-semibold">{t('common.seeAll')}</Text>
            </Pressable>
          </View>
          <FlatList
            data={recommendedVehicles}
            keyExtractor={(item) => `rec-${item.id}`}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="px-4"
            renderItem={renderVehicleCard}
          />
        </View>
      </ScrollView>

      {/* City Selector Modal */}
      <Modal visible={cityPickerVisible} transparent animationType="fade">
        <Pressable
          onPress={() => setCityPickerVisible(false)}
          className="flex-1 bg-black/50 justify-center items-center p-4"
        >
          <Card className="w-full max-w-sm p-4">
            <Text variant="heading" className="mb-3 font-bold">{t('home.selectCity')}</Text>
            <View className="gap-2">
              {IRAQ_CITIES.map((city) => (
                <TouchableOpacity
                  key={city}
                  onPress={() => {
                    setSelectedCity(city);
                    setCityPickerVisible(false);
                  }}
                  className={`p-3 rounded-lg flex-row items-center justify-between ${
                    selectedCity === city ? 'bg-primary/10' : 'bg-muted/40'
                  }`}
                >
                  <Text className={selectedCity === city ? 'font-bold text-primary' : 'font-medium'}>
                    {city}
                  </Text>
                  {selectedCity === city && <MapPin size={16} color={primaryColor} />}
                </TouchableOpacity>
              ))}
            </View>
          </Card>
        </Pressable>
      </Modal>
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    </Screen>
  );
}