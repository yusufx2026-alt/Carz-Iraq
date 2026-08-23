import { Image } from 'expo-image';
import { router } from 'expo-router';
import {
  ArrowUpDown,
  Check,
  ChevronDown,
  Filter,
  Fuel,
  Gauge,
  Heart,
  LayoutGrid,
  List,
  MapPin,
  RefreshCw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import { Screen } from '@/components/common/screen';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { toast } from '@/components/ui/toast';
import { IRAQ_GOVERNORATES } from '@/constants/app';
import { useAuth } from '@/features/auth/useAuth';
import { usePublishedCars } from '@/features/cars/useCars';
import type { CarListFilters } from '@/services/cars.service';
import { useMyFavorites, useToggleFavorite } from '@/features/favorites/useFavorites';
import { useThemeColor } from '@/hooks/useThemeColor';
import { getPublicUrl } from '@/lib/storage';
import { useAuthModalStore } from '@/stores/authModalStore';
import { useGuestStore } from '@/stores/guestStore';
import { useLocaleStore } from '@/stores/localeStore';
import type { CarWithMedia } from '@/types/car';
import type { BodyTypeEnum, ConditionTypeEnum, FuelTypeEnum, TransmissionTypeEnum } from '@/types/database.types';
import { formatCurrency, formatNumber } from '@/utils/currency';

const { width } = Dimensions.get('window');

const BODY_TYPES: BodyTypeEnum[] = ['SUV', 'SEDAN', 'CROSSOVER', 'PICKUP', 'COUPE', 'HATCHBACK'];

const FUEL_TYPES: FuelTypeEnum[] = ['PETROL', 'DIESEL', 'HYBRID', 'ELECTRIC'];

const TRANSMISSIONS: TransmissionTypeEnum[] = ['AUTOMATIC', 'MANUAL', 'CVT'];

const CONDITIONS: ConditionTypeEnum[] = ['NEW', 'USED', 'CERTIFIED_PRE_OWNED'];

export default function ExploreScreen() {
  const { t } = useTranslation();
  const { userId } = useAuth();
  const language = useLocaleStore((state) => state.language);
  const primaryColor = useThemeColor('primary');
  const mutedColor = useThemeColor('mutedForeground');
  const destructiveColor = useThemeColor('destructive');

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filtersModalVisible, setFiltersModalVisible] = useState(false);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const [selectedBodyType, setSelectedBodyType] = useState<BodyTypeEnum | undefined>();
  const [selectedFuelType, setSelectedFuelType] = useState<FuelTypeEnum | undefined>();
  const [selectedTransmission, setSelectedTransmission] = useState<TransmissionTypeEnum | undefined>();
  const [selectedCondition, setSelectedCondition] = useState<ConditionTypeEnum | undefined>();
  const [selectedGovernorate, setSelectedGovernorate] = useState<string | undefined>();
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [minYear, setMinYear] = useState<string>('');
  const [maxYear, setMaxYear] = useState<string>('');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc' | 'year_desc' | 'mileage_asc'>('newest');

  // Query Params
  const queryFilters: CarListFilters = useMemo(
    () => ({
      query: searchQuery.trim() || undefined,
      bodyType: selectedBodyType,
      fuelType: selectedFuelType,
      transmission: selectedTransmission,
      condition: selectedCondition,
      governorate: selectedGovernorate,
      priceMin: minPrice ? parseFloat(minPrice) : undefined,
      priceMax: maxPrice ? parseFloat(maxPrice) : undefined,
      yearMin: minYear ? parseInt(minYear, 10) : undefined,
      yearMax: maxYear ? parseInt(maxYear, 10) : undefined,
      sortBy,
      limit: 50,
    }),
    [
      searchQuery,
      selectedBodyType,
      selectedFuelType,
      selectedTransmission,
      selectedCondition,
      selectedGovernorate,
      minPrice,
      maxPrice,
      minYear,
      maxYear,
      sortBy,
    ],
  );

  const carsQuery = usePublishedCars(queryFilters);
  const favoritesQuery = useMyFavorites(userId);
  const toggleFavoriteMutation = useToggleFavorite();

  const favoriteIds = new Set((favoritesQuery.data ?? []).map((c) => c.id));
  const vehicles = carsQuery.data ?? [];

  const activeFiltersCount = [
    selectedBodyType,
    selectedFuelType,
    selectedTransmission,
    selectedCondition,
    selectedGovernorate,
    minPrice,
    maxPrice,
    minYear,
    maxYear,
  ].filter(Boolean).length;

  const handleClearFilters = () => {
    setSelectedBodyType(undefined);
    setSelectedFuelType(undefined);
    setSelectedTransmission(undefined);
    setSelectedCondition(undefined);
    setSelectedGovernorate(undefined);
    setMinPrice('');
    setMaxPrice('');
    setMinYear('');
    setMaxYear('');
    setSearchQuery('');
  };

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
              newFavState ? t('explore.toast.savedTitle') : t('explore.toast.removedTitle'),
              newFavState
                ? t('explore.toast.savedDescription')
                : t('explore.toast.removedDescription'),
            );
          }
        },
      },
    );
  };


  const renderGridItem = ({ item }: { item: CarWithMedia }) => {
    const isFav = favoriteIds.has(item.id);
    const coverImage = item.images?.find((img) => img.is_cover)?.storage_path || item.images?.[0]?.storage_path;
    const imageUrl = coverImage
      ? getPublicUrl('car-images', coverImage)
      : 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=600';

    return (
      <Card className="flex-1 m-1.5 overflow-hidden p-0">
        <Pressable onPress={() => router.push(`/(customer)/cars/${item.id}`)}>
          <View className="relative aspect-[16/11] w-full bg-muted">
            <Image source={{ uri: imageUrl }} style={{ flex: 1 }} contentFit="cover" />
            <TouchableOpacity
              onPress={() => handleToggleFavorite(item.id)}
              className="absolute right-2 top-2 h-7 w-7 items-center justify-center rounded-full bg-black/40"
              activeOpacity={0.7}
            >
              <Heart
                size={15}
                color={isFav ? destructiveColor : '#FFFFFF'}
                fill={isFav ? destructiveColor : 'transparent'}
              />
            </TouchableOpacity>
          </View>
          <View className="p-2.5 gap-1">
            <Text className="font-semibold text-sm" numberOfLines={1}>
              {item.title}
            </Text>
            <Text className="text-primary font-bold text-base">
              {formatCurrency(item.price_amount, item.price_currency, language)}
            </Text>
            <View className="flex-row items-center gap-2 pt-0.5">
              <Badge variant="secondary" label={String(item.year)} />
              <Text variant="caption">{t('car.mileageUnit', { value: formatNumber(item.mileage_km, language) })}</Text>
            </View>
          </View>
        </Pressable>
      </Card>
    );
  };

  const renderListItem = ({ item }: { item: CarWithMedia }) => {
    const isFav = favoriteIds.has(item.id);
    const coverImage = item.images?.find((img) => img.is_cover)?.storage_path || item.images?.[0]?.storage_path;
    const imageUrl = coverImage
      ? getPublicUrl('car-images', coverImage)
      : 'https://images.unsplash.com/photo-1542282088-72c9c27ed0cd?w=600';

    return (
      <Card className="mb-3 overflow-hidden p-0">
        <Pressable
          onPress={() => router.push(`/(customer)/cars/${item.id}`)}
          className="flex-row"
        >
          <View className="relative w-36 aspect-[4/3] bg-muted">
            <Image source={{ uri: imageUrl }} style={{ flex: 1 }} contentFit="cover" />
            <TouchableOpacity
              onPress={() => handleToggleFavorite(item.id)}
              className="absolute right-1.5 top-1.5 h-6 w-6 items-center justify-center rounded-full bg-black/40"
              activeOpacity={0.7}
            >
              <Heart
                size={14}
                color={isFav ? destructiveColor : '#FFFFFF'}
                fill={isFav ? destructiveColor : 'transparent'}
              />
            </TouchableOpacity>
          </View>

          <View className="flex-1 p-3 justify-between">
            <View className="gap-1">
              <Text className="font-semibold text-base" numberOfLines={1}>
                {item.title}
              </Text>
              <Text className="text-primary font-bold text-lg">
                {formatCurrency(item.price_amount, item.price_currency, language)}
              </Text>
            </View>

            <View className="flex-row flex-wrap items-center gap-2 pt-2">
              <Badge variant="secondary" label={String(item.year)} />
              <View className="flex-row items-center gap-1">
                <Gauge size={12} color={mutedColor} />
                <Text variant="caption">{t('car.mileageUnit', { value: formatNumber(item.mileage_km, language) })}</Text>
              </View>
              <View className="flex-row items-center gap-1">
                <Fuel size={12} color={mutedColor} />
                <Text variant="caption">{t(`fuelTypes.${item.fuel_type ?? 'PETROL'}`)}</Text>
              </View>
            </View>
          </View>
        </Pressable>
      </Card>
    );
  };

  return (
    <Screen edges={['top']}>
      {/* Search Header Bar */}
      <View className="px-4 pt-2 pb-3 gap-2.5">
        <View className="flex-row items-center gap-2">
          <View className="flex-1 flex-row items-center rounded-xl border border-border bg-card px-3 py-2 shadow-sm">
            <Search size={18} color={mutedColor} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={t('explore.searchPlaceholder')}
              className="flex-1 ml-2 text-foreground font-medium text-sm"
              placeholderTextColor={mutedColor}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color={mutedColor} />
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            onPress={() => setFiltersModalVisible(true)}
            className={`h-11 px-3.5 rounded-xl border flex-row items-center gap-1.5 ${
              activeFiltersCount > 0
                ? 'bg-primary border-primary'
                : 'bg-card border-border'
            }`}
            activeOpacity={0.7}
          >
            <SlidersHorizontal
              size={18}
              color={activeFiltersCount > 0 ? '#FFFFFF' : mutedColor}
            />
            {activeFiltersCount > 0 && (
              <View className="h-5 w-5 rounded-full bg-white items-center justify-center">
                <Text className="text-primary font-bold text-xs">{activeFiltersCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* View Mode & Sort Controls */}
        <View className="flex-row items-center justify-between">
          <TouchableOpacity
            onPress={() => setSortModalVisible(true)}
            className="flex-row items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5"
            activeOpacity={0.7}
          >
            <ArrowUpDown size={14} color={mutedColor} />
            <Text className="text-xs font-semibold">
              {t(`explore.sort.${sortBy === 'price_asc' ? 'priceAsc' : sortBy === 'price_desc' ? 'priceDesc' : sortBy === 'year_desc' ? 'yearDesc' : sortBy === 'mileage_asc' ? 'mileageAsc' : 'newest'}`)}
            </Text>
            <ChevronDown size={12} color={mutedColor} />
          </TouchableOpacity>

          <View className="flex-row items-center gap-1 bg-muted p-0.5 rounded-lg">
            <TouchableOpacity
              onPress={() => setViewMode('grid')}
              className={`p-1.5 rounded-md ${viewMode === 'grid' ? 'bg-card shadow-xs' : ''}`}
            >
              <LayoutGrid size={16} color={viewMode === 'grid' ? primaryColor : mutedColor} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setViewMode('list')}
              className={`p-1.5 rounded-md ${viewMode === 'list' ? 'bg-card shadow-xs' : ''}`}
            >
              <List size={16} color={viewMode === 'list' ? primaryColor : mutedColor} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Main Results List */}
      <View className="flex-1 px-2.5">
        {carsQuery.isLoading ? (
          <View className="flex-1 items-center justify-center p-8">
            <ActivityIndicator size="large" color={primaryColor} />
            <Text className="mt-3 text-muted-foreground font-medium">{t('common.loading')}</Text>
          </View>
        ) : carsQuery.isError ? (
          <View className="flex-1 items-center justify-center p-8">
            <Text className="text-destructive font-bold text-base">{t('errors.title')}</Text>
            <Button
              className="mt-4"
              variant="outline"
              label={t('common.retry')}
              onPress={() => carsQuery.refetch()}
            />
          </View>
        ) : vehicles.length === 0 ? (
          <EmptyState
            title={t('explore.noResultsTitle')}
            description={t('explore.noResultsDescription')}
            actionLabel={t('explore.clearFilters')}
            onAction={handleClearFilters}
          />
        ) : (
          <FlatList
            key={viewMode}
            data={vehicles}
            keyExtractor={(item) => item.id}
            numColumns={viewMode === 'grid' ? 2 : 1}
            renderItem={viewMode === 'grid' ? renderGridItem : renderListItem}
            contentContainerClassName="pb-16"
            showsVerticalScrollIndicator={false}
            refreshControl={
              <RefreshControl
                refreshing={carsQuery.isRefetching}
                onRefresh={() => carsQuery.refetch()}
              />
            }
          />
        )}
      </View>

      {/* Filter Bottom Sheet Modal */}
      <Modal visible={filtersModalVisible} animationType="slide" transparent>
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[85%] rounded-t-3xl bg-card p-5 gap-4">
            <View className="flex-row items-center justify-between border-b border-border pb-3">
              <Text variant="title" className="font-bold">{t('explore.filtersTitle')}</Text>
              <TouchableOpacity onPress={() => setFiltersModalVisible(false)}>
                <X size={22} color={mutedColor} />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} className="gap-5">
              {/* Body Type */}
              <View className="gap-2">
                <Text className="font-semibold text-sm">{t('car.bodyType')}</Text>
                <View className="flex-row flex-wrap gap-2">
                  {BODY_TYPES.map((bt) => (
                    <TouchableOpacity
                      key={bt}
                      onPress={() =>
                        setSelectedBodyType(selectedBodyType === bt ? undefined : bt)
                      }
                      className={`px-3 py-2 rounded-full border ${
                        selectedBodyType === bt
                          ? 'bg-primary border-primary'
                          : 'bg-muted border-border'
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          selectedBodyType === bt ? 'text-white' : 'text-foreground'
                        }`}
                      >
                        {t(`bodyTypes.${bt}`)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Price Range */}
              <View className="gap-2">
                <Text className="font-semibold text-sm">{t('car.price')}</Text>
                <View className="flex-row items-center gap-3">
                  <Input
                    placeholder={t('carRequest.fields.minPrice')}
                    keyboardType="numeric"
                    value={minPrice}
                    onChangeText={setMinPrice}
                    className="flex-1"
                  />
                  <Text className="text-muted-foreground">-</Text>
                  <Input
                    placeholder={t('carRequest.fields.maxPrice')}
                    keyboardType="numeric"
                    value={maxPrice}
                    onChangeText={setMaxPrice}
                    className="flex-1"
                  />
                </View>
              </View>

              {/* Year Range */}
              <View className="gap-2">
                <Text className="font-semibold text-sm">{t('car.year')}</Text>
                <View className="flex-row items-center gap-3">
                  <Input
                    placeholder={t('carRequest.fields.minYear')}
                    keyboardType="numeric"
                    value={minYear}
                    onChangeText={setMinYear}
                    className="flex-1"
                  />
                  <Text className="text-muted-foreground">-</Text>
                  <Input
                    placeholder={t('carRequest.fields.maxYear')}
                    keyboardType="numeric"
                    value={maxYear}
                    onChangeText={setMaxYear}
                    className="flex-1"
                  />
                </View>
              </View>

              {/* Condition */}
              <View className="gap-2">
                <Text className="font-semibold text-sm">{t('car.condition')}</Text>
                <View className="flex-row flex-wrap gap-2">
                  {CONDITIONS.map((cond) => (
                    <TouchableOpacity
                      key={cond}
                      onPress={() =>
                        setSelectedCondition(selectedCondition === cond ? undefined : cond)
                      }
                      className={`px-3 py-2 rounded-full border ${
                        selectedCondition === cond
                          ? 'bg-primary border-primary'
                          : 'bg-muted border-border'
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          selectedCondition === cond ? 'text-white' : 'text-foreground'
                        }`}
                      >
                        {t(`car.condition_.${cond}`)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* Fuel Type */}
              <View className="gap-2">
                <Text className="font-semibold text-sm">{t('car.fuelType')}</Text>
                <View className="flex-row flex-wrap gap-2">
                  {FUEL_TYPES.map((ft) => (
                    <TouchableOpacity
                      key={ft}
                      onPress={() =>
                        setSelectedFuelType(selectedFuelType === ft ? undefined : ft)
                      }
                      className={`px-3 py-2 rounded-full border ${
                        selectedFuelType === ft
                          ? 'bg-primary border-primary'
                          : 'bg-muted border-border'
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          selectedFuelType === ft ? 'text-white' : 'text-foreground'
                        }`}
                      >
                        {t(`fuelTypes.${ft}`)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              {/* City / Governorate */}
              <View className="gap-2">
                <Text className="font-semibold text-sm">{t('carRequest.fields.city')}</Text>
                <View className="flex-row flex-wrap gap-2">
                  {IRAQ_GOVERNORATES.map((code) => (
                    <TouchableOpacity
                      key={code}
                      onPress={() =>
                        setSelectedGovernorate(selectedGovernorate === code ? undefined : code)
                      }
                      className={`px-3 py-2 rounded-full border ${
                        selectedGovernorate === code
                          ? 'bg-primary border-primary'
                          : 'bg-muted border-border'
                      }`}
                    >
                      <Text
                        className={`text-xs font-semibold ${
                          selectedGovernorate === code ? 'text-white' : 'text-foreground'
                        }`}
                      >
                        {t(`governorates.${code}`)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </ScrollView>

            <View className="flex-row items-center gap-3 pt-3 border-t border-border">
              <Button
                variant="outline"
                className="flex-1"
                label={t('explore.clearFilters')}
                onPress={handleClearFilters}
              />
              <Button
                className="flex-1"
                label={t('explore.applyFilters')}
                onPress={() => setFiltersModalVisible(false)}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Sort Selector Modal */}
      <Modal visible={sortModalVisible} transparent animationType="fade">
        <Pressable
          onPress={() => setSortModalVisible(false)}
          className="flex-1 bg-black/50 justify-center items-center p-4"
        >
          <Card className="w-full max-w-sm p-4">
            <Text variant="heading" className="mb-3 font-bold">{t('explore.sort.label')}</Text>
            <View className="gap-2">
              {[
                { label: t('explore.sort.newest'), value: 'newest' },
                { label: t('explore.sort.priceAsc'), value: 'price_asc' },
                { label: t('explore.sort.priceDesc'), value: 'price_desc' },
                { label: t('explore.sort.yearDesc'), value: 'year_desc' },
                { label: t('explore.sort.mileageAsc'), value: 'mileage_asc' },
              ].map((opt) => (
                <TouchableOpacity
                  key={opt.value}
                  onPress={() => {
                    setSortBy(opt.value as any);
                    setSortModalVisible(false);
                  }}
                  className={`p-3 rounded-lg flex-row items-center justify-between ${
                    sortBy === opt.value ? 'bg-primary/10' : 'bg-muted/40'
                  }`}
                >
                  <Text className={sortBy === opt.value ? 'font-bold text-primary' : 'font-medium'}>
                    {opt.label}
                  </Text>
                  {sortBy === opt.value && <Check size={16} color={primaryColor} />}
                </TouchableOpacity>
              ))}
            </View>
          </Card>
        </Pressable>
      </Modal>
    </Screen>
  );
}
