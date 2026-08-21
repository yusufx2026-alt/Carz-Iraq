import { create } from 'zustand';

import type { BodyType, ConditionType, FuelType, TransmissionType } from '@/constants/statuses';

/**
 * Ephemeral car-search filter/sort state. This is UI state, not server
 * state: it shapes the query TanStack Query sends (see queryKeys.cars.list),
 * but the results themselves are never cached here -- only the filter
 * selection, so it survives navigating to a car's detail screen and back.
 * Deliberately not persisted to disk; a fresh search starts from defaults.
 */
export type SortOption = 'newest' | 'price_asc' | 'price_desc' | 'year_desc' | 'mileage_asc';

export interface CarFilters {
  query: string;
  brandId?: string;
  modelId?: string;
  priceMin?: number;
  priceMax?: number;
  yearMin?: number;
  yearMax?: number;
  mileageMax?: number;
  bodyType?: BodyType;
  fuelType?: FuelType;
  transmission?: TransmissionType;
  condition?: ConditionType;
  color?: string;
  /** Same "plain string, not a generated enum" typing car_requests.governorate/showroom_branches.governorate already use throughout this codebase. */
  governorate?: string;
  showroomId?: string;
  sort: SortOption;
}

interface FiltersState {
  filters: CarFilters;
  setFilter: <K extends keyof CarFilters>(key: K, value: CarFilters[K]) => void;
  resetFilters: () => void;
}

const defaultFilters: CarFilters = {
  query: '',
  sort: 'newest',
};

export const useFiltersStore = create<FiltersState>((set) => ({
  filters: defaultFilters,
  setFilter: (key, value) => set((state) => ({ filters: { ...state.filters, [key]: value } })),
  resetFilters: () => set({ filters: defaultFilters }),
}));
