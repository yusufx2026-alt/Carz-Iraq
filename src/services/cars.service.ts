import { PUBLIC_LISTING_STATUSES } from '@/constants/statuses';
import type {
  BodyType,
  ConditionType,
  DealerVerificationStatus,
  FuelType,
  TransmissionType,
} from '@/constants/statuses';
import { getPublicUrl } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import type { Car, CarFeature, CarSummary, CarWithMedia } from '@/types/car';
import type { Showroom, ShowroomBranch } from '@/types/showroom';
import { toAppError } from '@/utils/errors';

import { listShowroomIdsByGovernorate } from './showrooms.service';

/**
 * Attaches each car's cover image (car_images.is_cover) as a displayable
 * URL -- shared by every screen that lists cars (Home's sections, Explore,
 * Favorites, ...) so "how do we get a car's cover image" lives in exactly
 * one place, and a list screen never has to fetch a whole gallery per car
 * the way the detail screen's getCarById() does.
 */
export async function attachCoverImages(cars: Car[]): Promise<CarSummary[]> {
  if (cars.length === 0) return [];

  const { data, error } = await supabase
    .from('car_images')
    .select('car_id, storage_path')
    .in(
      'car_id',
      cars.map((car) => car.id),
    )
    .eq('is_cover', true);
  if (error) throw toAppError(error);

  const coverPathByCarId = new Map((data ?? []).map((row) => [row.car_id, row.storage_path]));
  return cars.map((car) => {
    const path = coverPathByCarId.get(car.id);
    return { ...car, coverImageUrl: path ? getPublicUrl('car-images', path) : null };
  });
}

export type CarSortOption = 'newest' | 'price_asc' | 'price_desc' | 'year_desc' | 'mileage_asc';

export interface CarListFilters {
  query?: string;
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
  governorate?: string;
  showroomId?: string;
}

export interface SearchCarsParams {
  filters: CarListFilters;
  sort: CarSortOption;
  /** 0-based. */
  page: number;
  pageSize?: number;
}

export interface SearchCarsResult {
  cars: CarSummary[];
  hasMore: boolean;
}

/**
 * The Explore screen's search: every filter dimension the spec names, plus
 * sort and offset pagination for infinite scroll -- mirrors the admin app's
 * own .range(from, to) pagination shape (getAdminNotifications()), the
 * established convention in this codebase rather than a new cursor-based
 * scheme. Only ever returns publicly-visible statuses -- mirrors the
 * cars_select RLS policy, not a substitute for it.
 */
export async function searchCars({
  filters,
  sort,
  page,
  pageSize = 20,
}: SearchCarsParams): Promise<SearchCarsResult> {
  let request = supabase.from('cars').select('*').in('status', PUBLIC_LISTING_STATUSES);

  // 'simple' matches the to_tsvector('simple', ...) config the search_vector
  // column was generated with (see cars.search_vector) -- English stemming
  // rules would be a poor fit alongside Arabic/mixed-script listing text.
  if (filters.query)
    request = request.textSearch('search_vector', filters.query, {
      type: 'websearch',
      config: 'simple',
    });
  if (filters.brandId) request = request.eq('brand_id', filters.brandId);
  if (filters.modelId) request = request.eq('model_id', filters.modelId);
  if (filters.priceMin != null) request = request.gte('price_amount', filters.priceMin);
  if (filters.priceMax != null) request = request.lte('price_amount', filters.priceMax);
  if (filters.yearMin != null) request = request.gte('year', filters.yearMin);
  if (filters.yearMax != null) request = request.lte('year', filters.yearMax);
  if (filters.mileageMax != null) request = request.lte('mileage_km', filters.mileageMax);
  if (filters.bodyType) request = request.eq('body_type', filters.bodyType);
  if (filters.fuelType) request = request.eq('fuel_type', filters.fuelType);
  if (filters.transmission) request = request.eq('transmission', filters.transmission);
  if (filters.condition) request = request.eq('condition', filters.condition);
  if (filters.color) request = request.ilike('exterior_color', `%${filters.color}%`);
  if (filters.showroomId) request = request.eq('showroom_id', filters.showroomId);

  if (filters.governorate) {
    const showroomIds = await listShowroomIdsByGovernorate(filters.governorate);
    if (showroomIds.length === 0) return { cars: [], hasMore: false };
    request = request.in('showroom_id', showroomIds);
  }

  switch (sort) {
    case 'newest':
      request = request.order('created_at', { ascending: false });
      break;
    case 'price_asc':
      request = request.order('price_amount', { ascending: true });
      break;
    case 'price_desc':
      request = request.order('price_amount', { ascending: false });
      break;
    case 'year_desc':
      request = request.order('year', { ascending: false });
      break;
    case 'mileage_asc':
      request = request.order('mileage_km', { ascending: true });
      break;
  }

  const from = page * pageSize;
  const to = from + pageSize - 1;
  const { data, error } = await request.range(from, to);
  if (error) throw toAppError(error);

  const cars = await attachCoverImages(data ?? []);
  return { cars, hasMore: cars.length === pageSize };
}

export interface CarDetail extends CarWithMedia {
  features: CarFeature[];
  showroom: Showroom;
  dealerVerificationStatus: DealerVerificationStatus;
  branch: ShowroomBranch | null;
}

export async function getCarById(carId: string): Promise<CarDetail> {
  const [carResult, imagesResult, videosResult, assignmentsResult] = await Promise.all([
    supabase.from('cars').select('*').eq('id', carId).single(),
    supabase.from('car_images').select('*').eq('car_id', carId).order('position'),
    supabase.from('car_videos').select('*').eq('car_id', carId).order('position'),
    supabase.from('car_feature_assignments').select('feature_id').eq('car_id', carId),
  ]);

  if (carResult.error) throw toAppError(carResult.error);
  if (imagesResult.error) throw toAppError(imagesResult.error);
  if (videosResult.error) throw toAppError(videosResult.error);
  if (assignmentsResult.error) throw toAppError(assignmentsResult.error);

  const featureIds = (assignmentsResult.data ?? []).map((row) => row.feature_id);
  let features: CarFeature[] = [];
  if (featureIds.length > 0) {
    const { data, error } = await supabase.from('car_features').select('*').in('id', featureIds);
    if (error) throw toAppError(error);
    features = data ?? [];
  }

  const { data: showroom, error: showroomError } = await supabase
    .from('showrooms')
    .select('*')
    .eq('id', carResult.data.showroom_id)
    .single();
  if (showroomError) throw toAppError(showroomError);

  const { data: dealer, error: dealerError } = await supabase
    .from('dealers')
    .select('verification_status')
    .eq('id', showroom.dealer_id)
    .single();
  if (dealerError) throw toAppError(dealerError);

  // The car's own branch if it was listed against a specific one, otherwise
  // the showroom's primary branch -- the same fallback rule used everywhere
  // else in this app a car needs a single "where is it" location.
  const branchQuery = carResult.data.branch_id
    ? supabase
        .from('showroom_branches')
        .select('*')
        .eq('id', carResult.data.branch_id)
        .maybeSingle()
    : supabase
        .from('showroom_branches')
        .select('*')
        .eq('showroom_id', showroom.id)
        .eq('is_primary', true)
        .maybeSingle();
  const { data: branch, error: branchError } = await branchQuery;
  if (branchError) throw toAppError(branchError);

  // Supabase increments this via an RPC (not a direct UPDATE) so viewing a
  // listing doesn't require write access to the whole `cars` row -- see
  // increment_car_view() in supabase/migrations/20260816090500_cars.sql.
  void supabase.rpc('increment_car_view', { target_car_id: carId });

  return {
    ...carResult.data,
    images: imagesResult.data ?? [],
    videos: videosResult.data ?? [],
    features,
    showroom,
    dealerVerificationStatus: dealer.verification_status,
    branch: branch ?? null,
  };
}

/** Same brand or same body type, excluding the car itself -- an honest, inspectable rule (never "AI"), matching Home's Recommended section's own standard. */
export async function listSimilarCars(car: Car, limit = 10): Promise<CarSummary[]> {
  let request = supabase
    .from('cars')
    .select('*')
    .in('status', PUBLIC_LISTING_STATUSES)
    .neq('id', car.id);

  request = car.body_type
    ? request.or(`brand_id.eq.${car.brand_id},body_type.eq.${car.body_type}`)
    : request.eq('brand_id', car.brand_id);

  const { data, error } = await request.limit(limit);
  if (error) throw toAppError(error);
  return attachCoverImages(data ?? []);
}

/** Preserves the caller's own ordering (Home's Recently Viewed section needs most-recent-first, not whatever order Postgres happens to return .in() rows in). */
export async function listCarsByIds(carIds: string[]): Promise<CarSummary[]> {
  if (carIds.length === 0) return [];

  const { data, error } = await supabase.from('cars').select('*').in('id', carIds);
  if (error) throw toAppError(error);

  const carById = new Map((data ?? []).map((car) => [car.id, car]));
  const ordered = carIds.map((id) => carById.get(id)).filter((car) => car != null);
  return attachCoverImages(ordered);
}

export async function listShowroomInventory(showroomId: string) {
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .eq('showroom_id', showroomId)
    .order('created_at', { ascending: false });
  if (error) throw toAppError(error);
  return data;
}
