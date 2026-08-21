import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { BottomSheet } from '@/components/ui/bottom-sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, type SelectOption } from '@/components/ui/select';
import { Text } from '@/components/ui/text';
import { IRAQ_GOVERNORATES } from '@/constants/app';
import {
  BODY_TYPES,
  CONDITION_TYPES,
  FUEL_TYPES,
  TRANSMISSION_TYPES,
  type BodyType,
  type ConditionType,
  type FuelType,
  type TransmissionType,
} from '@/constants/statuses';
import { useBrands, useModels } from '@/features/catalog/useCatalog';
import { useApprovedShowrooms } from '@/features/showrooms/useShowrooms';
import { useFiltersStore } from '@/stores/filtersStore';

export interface FilterSheetProps {
  visible: boolean;
  onClose: () => void;
  /** Called after Show Results is pressed, so the caller can close and refetch in one place. */
  onApply: () => void;
}

/**
 * Every filter dimension the spec names (§26-33), reading/writing
 * useFiltersStore directly -- the store already modeled every one of these
 * fields before this component existed. Brand/Model/Showroom options come
 * from real queries (useBrands/useModels/useApprovedShowrooms); Color has no
 * enum in this schema (cars.exterior_color is free text), so it stays a
 * free-text filter rather than a fabricated list.
 */
export function FilterSheet({ visible, onClose, onApply }: FilterSheetProps) {
  const { t } = useTranslation();
  const filters = useFiltersStore((state) => state.filters);
  const setFilter = useFiltersStore((state) => state.setFilter);
  const resetFilters = useFiltersStore((state) => state.resetFilters);
  const showroomsQuery = useApprovedShowrooms();
  const brandsQuery = useBrands();
  const modelsQuery = useModels(filters.brandId);

  const brandOptions: SelectOption[] = (brandsQuery.data ?? []).map((brand) => ({
    value: brand.id,
    label: brand.name,
  }));
  const modelOptions: SelectOption[] = (modelsQuery.data ?? []).map((model) => ({
    value: model.id,
    label: model.name,
  }));

  const bodyTypeOptions: SelectOption<BodyType>[] = BODY_TYPES.map((value) => ({
    value,
    label: t(`bodyTypes.${value}`, value),
  }));
  const fuelTypeOptions: SelectOption<FuelType>[] = FUEL_TYPES.map((value) => ({
    value,
    label: t(`fuelTypes.${value}`, value),
  }));
  const transmissionOptions: SelectOption<TransmissionType>[] = TRANSMISSION_TYPES.map((value) => ({
    value,
    label: t(`transmissionTypes.${value}`, value),
  }));
  const conditionOptions: SelectOption<ConditionType>[] = CONDITION_TYPES.map((value) => ({
    value,
    label: t(`car.condition_.${value}`),
  }));
  const governorateOptions: SelectOption[] = IRAQ_GOVERNORATES.map((code) => ({
    value: code,
    label: t(`governorates.${code}`, code),
  }));
  const showroomOptions: SelectOption[] = (showroomsQuery.data ?? []).map((showroom) => ({
    value: showroom.id,
    label: showroom.name,
  }));

  return (
    <BottomSheet visible={visible} onClose={onClose} contentClassName="max-h-[85%]">
      <Text variant="heading" className="mb-3">
        {t('common.filters')}
      </Text>
      <ScrollView contentContainerClassName="gap-4 pb-2">
        <Select
          label={t('car.brand')}
          placeholder={t('common.any')}
          value={filters.brandId}
          options={brandOptions}
          onChange={(value) => {
            setFilter('brandId', value);
            setFilter('modelId', undefined);
          }}
        />
        <Select
          label={t('car.model')}
          placeholder={t('common.any')}
          value={filters.modelId}
          options={modelOptions}
          onChange={(value) => setFilter('modelId', value)}
          disabled={!filters.brandId}
        />

        <View className="flex-row gap-3">
          <Input
            label={t('carRequest.fields.minPrice')}
            keyboardType="numeric"
            value={filters.priceMin?.toString() ?? ''}
            onChangeText={(text) => setFilter('priceMin', text ? Number(text) : undefined)}
            containerClassName="flex-1"
          />
          <Input
            label={t('carRequest.fields.maxPrice')}
            keyboardType="numeric"
            value={filters.priceMax?.toString() ?? ''}
            onChangeText={(text) => setFilter('priceMax', text ? Number(text) : undefined)}
            containerClassName="flex-1"
          />
        </View>

        <View className="flex-row gap-3">
          <Input
            label={t('carRequest.fields.minYear')}
            keyboardType="numeric"
            value={filters.yearMin?.toString() ?? ''}
            onChangeText={(text) => setFilter('yearMin', text ? Number(text) : undefined)}
            containerClassName="flex-1"
          />
          <Input
            label={t('carRequest.fields.maxYear')}
            keyboardType="numeric"
            value={filters.yearMax?.toString() ?? ''}
            onChangeText={(text) => setFilter('yearMax', text ? Number(text) : undefined)}
            containerClassName="flex-1"
          />
        </View>

        <Input
          label={t('carRequest.fields.maxMileage')}
          keyboardType="numeric"
          value={filters.mileageMax?.toString() ?? ''}
          onChangeText={(text) => setFilter('mileageMax', text ? Number(text) : undefined)}
        />

        <Select
          label={t('car.bodyType')}
          placeholder={t('common.any')}
          value={filters.bodyType}
          options={bodyTypeOptions}
          onChange={(value) => setFilter('bodyType', value)}
        />
        <Select
          label={t('car.fuelType')}
          placeholder={t('common.any')}
          value={filters.fuelType}
          options={fuelTypeOptions}
          onChange={(value) => setFilter('fuelType', value)}
        />
        <Select
          label={t('car.transmission')}
          placeholder={t('common.any')}
          value={filters.transmission}
          options={transmissionOptions}
          onChange={(value) => setFilter('transmission', value)}
        />
        <Select
          label={t('car.condition')}
          placeholder={t('common.any')}
          value={filters.condition}
          options={conditionOptions}
          onChange={(value) => setFilter('condition', value)}
        />
        <Input
          label={t('car.exteriorColor')}
          value={filters.color ?? ''}
          onChangeText={(text) => setFilter('color', text || undefined)}
        />
        <Select
          label={t('carRequest.fields.city')}
          placeholder={t('common.any')}
          value={filters.governorate}
          options={governorateOptions}
          onChange={(value) => setFilter('governorate', value)}
        />
        <Select
          label={t('nav.showroom')}
          placeholder={t('common.any')}
          value={filters.showroomId}
          options={showroomOptions}
          onChange={(value) => setFilter('showroomId', value)}
        />
      </ScrollView>

      <View className="mt-3 flex-row gap-3">
        <Button
          variant="outline"
          label={t('common.reset')}
          onPress={resetFilters}
          className="flex-1"
        />
        <Button
          label={t('filters.showResults')}
          onPress={() => {
            onApply();
            onClose();
          }}
          className="flex-1"
        />
      </View>
    </BottomSheet>
  );
}
