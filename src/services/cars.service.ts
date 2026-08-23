import { PUBLIC_LISTING_STATUSES } from '@/constants/statuses';
import type {
  BodyType,
  ConditionType,
  DealerVerificationStatus,
  DrivetrainType,
  FuelType,
  TransmissionType,
} from '@/constants/statuses';
import {
  buildStoragePath,
  buildUniqueFilename,
  deleteStorageObject,
  getPublicUrl,
  resolveImageContentType,
  uploadImageAsset,
} from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import type { Car, CarFeature, CarInsert, CarSummary, CarUpdate, CarWithMedia } from '@/types/car';
import type { CurrencyEnum, ListingStatusEnum } from '@/types/database.types';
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
  mileageMin?: number;
  mileageMax?: number;
  bodyType?: BodyType;
  fuelType?: FuelType;
  transmission?: TransmissionType;
  condition?: ConditionType;
  color?: string;
  governorate?: string;
  showroomId?: string;
  city?: string;
  sortBy?: CarSortOption;
  limit?: number;
  offset?: number;
}

export type DealerInventoryTab =
  | 'all'
  | 'draft'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'reserved'
  | 'sold'
  | 'archived';

/** Public storefront listing: only ever returns publicly-visible statuses -- mirrors the cars_select RLS policy, not a substitute for it. */
export async function listPublishedCars(filters: CarListFilters = {}): Promise<CarWithMedia[]> {
  let request = supabase
    .from('cars')
    .select(`
      *,
      images:car_images(*),
      videos:car_videos(*),
      showroom:showrooms(id, name, logo_url, rating_average, is_featured)
    `)
    .in('status', PUBLIC_LISTING_STATUSES);

  if (filters.query) {
    request = request.ilike('title', `%${filters.query}%`);
  }
  if (filters.brandId) request = request.eq('brand_id', filters.brandId);
  if (filters.modelId) request = request.eq('model_id', filters.modelId);
  if (filters.priceMin != null) request = request.gte('price_amount', filters.priceMin);
  if (filters.priceMax != null) request = request.lte('price_amount', filters.priceMax);
  if (filters.yearMin != null) request = request.gte('year', filters.yearMin);
  if (filters.yearMax != null) request = request.lte('year', filters.yearMax);
  if (filters.mileageMin != null) request = request.gte('mileage_km', filters.mileageMin);
  if (filters.mileageMax != null) request = request.lte('mileage_km', filters.mileageMax);
  if (filters.bodyType) request = request.eq('body_type', filters.bodyType);
  if (filters.fuelType) request = request.eq('fuel_type', filters.fuelType);
  if (filters.transmission) request = request.eq('transmission', filters.transmission);
  if (filters.condition) request = request.eq('condition', filters.condition);
  if (filters.color) request = request.ilike('exterior_color', `%${filters.color}%`);
  if (filters.showroomId) request = request.eq('showroom_id', filters.showroomId);

  if (filters.governorate) {
    const showroomIds = await listShowroomIdsByGovernorate(filters.governorate);
    if (showroomIds.length === 0) return [];
    request = request.in('showroom_id', showroomIds);
  }

  // Sorting
  switch (filters.sortBy) {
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
    case 'newest':
    default:
      request = request.order('created_at', { ascending: false });
      break;
  }

  if (filters.limit) {
    const from = filters.offset ?? 0;
    request = request.range(from, from + filters.limit - 1);
  }

  const { data, error } = await request;
  if (error) throw toAppError(error);
  return (data as any) ?? [];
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

  if (filters.query) {
    request = request.ilike('title', `%${filters.query}%`);
  }
  if (filters.brandId) request = request.eq('brand_id', filters.brandId);
  if (filters.modelId) request = request.eq('model_id', filters.modelId);
  if (filters.priceMin != null) request = request.gte('price_amount', filters.priceMin);
  if (filters.priceMax != null) request = request.lte('price_amount', filters.priceMax);
  if (filters.yearMin != null) request = request.gte('year', filters.yearMin);
  if (filters.yearMax != null) request = request.lte('year', filters.yearMax);
  if (filters.mileageMin != null) request = request.gte('mileage_km', filters.mileageMin);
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

export async function listShowroomInventory(
  showroomId: string,
  tab: DealerInventoryTab = 'all',
): Promise<CarWithMedia[]> {
  let query = supabase
    .from('cars')
    .select(`
      *,
      images:car_images(*),
      videos:car_videos(*)
    `)
    .eq('showroom_id', showroomId)
    .order('created_at', { ascending: false });

  switch (tab) {
    case 'draft':
      query = query.eq('status', 'DRAFT');
      break;
    case 'pending':
      query = query.eq('status', 'PENDING_REVIEW');
      break;
    case 'approved':
      query = query.in('status', ['APPROVED', 'PUBLISHED']);
      break;
    case 'rejected':
      query = query.eq('status', 'REJECTED');
      break;
    case 'reserved':
      query = query.eq('status', 'RESERVED');
      break;
    case 'sold':
      query = query.eq('status', 'SOLD');
      break;
    case 'archived':
      query = query.eq('status', 'ARCHIVED');
      break;
    case 'all':
    default:
      query = query.not('status', 'eq', 'ARCHIVED');
      break;
  }

  const { data, error } = await query;
  if (error) throw toAppError(error);
  return (data as any) ?? [];
}

export async function createCarListing(
  car: CarInsert,
  images: { storage_path: string; is_cover: boolean; position: number }[] = [],
): Promise<CarWithMedia> {
  const { data: createdCar, error: carError } = await supabase
    .from('cars')
    .insert(car)
    .select('*')
    .single();

  if (carError) throw toAppError(carError);

  if (images.length > 0) {
    const imageInserts = images.map((img) => ({
      car_id: createdCar.id,
      storage_path: img.storage_path,
      is_cover: img.is_cover,
      position: img.position,
    }));
    await supabase.from('car_images').insert(imageInserts);
  }

  return getCarById(createdCar.id);
}

export async function updateCarListing(
  carId: string,
  updates: CarUpdate,
): Promise<Car> {
  const { data, error } = await supabase
    .from('cars')
    .update(updates)
    .eq('id', carId)
    .select('*')
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function duplicateCarListing(carId: string, createdBy: string): Promise<CarWithMedia> {
  const original = await getCarById(carId);
  const newCarData: CarInsert = {
    showroom_id: original.showroom_id,
    branch_id: original.branch_id,
    created_by: createdBy,
    brand_id: original.brand_id,
    model_id: original.model_id,
    variant_id: original.variant_id,
    title: `${original.title} (Copy)`,
    description: original.description,
    condition: original.condition,
    year: original.year,
    mileage_km: original.mileage_km,
    price_amount: original.price_amount,
    price_currency: original.price_currency,
    is_price_negotiable: original.is_price_negotiable,
    exterior_color: original.exterior_color,
    interior_color: original.interior_color,
    vin: null,
    fuel_type: original.fuel_type,
    transmission: original.transmission,
    drivetrain: original.drivetrain,
    body_type: original.body_type,
    status: 'DRAFT',
  };

  const imagesToCopy = (original.images ?? []).map((img) => ({
    storage_path: img.storage_path,
    is_cover: img.is_cover,
    position: img.position,
  }));

  return createCarListing(newCarData, imagesToCopy);
}

export async function deleteCarListing(carId: string): Promise<void> {
  const { error } = await supabase.from('cars').delete().eq('id', carId);
  if (error) throw toAppError(error);
}

// ----------------------------------------------------------------------------
// Dealer inventory management (Prompt 32 Phase D)
// ----------------------------------------------------------------------------

export type DealerCarStatusFilter = ListingStatusEnum | 'ALL';

export interface ListDealerCarsParams {
  showroomIds: string[];
  status?: DealerCarStatusFilter;
  query?: string;
}

/**
 * The Inventory tab's own list -- every status (unlike searchCars(), which
 * only ever returns the public-visible subset), across every showroom the
 * caller manages, cars_select RLS already scopes this correctly to "public
 * rows, or rows I'm a showroom member of" (§6) -- this is client-side
 * filtering *within* that already-authorized set, not a new trust boundary.
 */
export async function listDealerCars({
  showroomIds,
  status,
  query,
}: ListDealerCarsParams): Promise<CarSummary[]> {
  if (showroomIds.length === 0) return [];

  let request = supabase.from('cars').select('*').in('showroom_id', showroomIds);
  if (status && status !== 'ALL') request = request.eq('status', status);
  if (query) {
    request = request.textSearch('search_vector', query, { type: 'websearch', config: 'simple' });
  }
  const { data, error } = await request.order('created_at', { ascending: false });
  if (error) throw toAppError(error);
  return attachCoverImages(data ?? []);
}

export interface CarCreateInput {
  showroomId: string;
  branchId: string | null;
  createdBy: string;
  brandId: string;
  modelId: string;
  title: string;
  description: string | null;
  condition: ConditionType;
  year: number;
  mileageKm: number;
  priceAmount: number;
  priceCurrency: string;
  isPriceNegotiable: boolean;
  exteriorColor: string | null;
  interiorColor: string | null;
  vin: string | null;
  fuelType: FuelType | null;
  transmission: TransmissionType | null;
  drivetrain: DrivetrainType | null;
  bodyType: BodyType | null;
}

/**
 * No car_variants selection in this wizard (variantId stays null) --
 * dealers can't create new variants (admin-only, RLS §6) and requiring one
 * to already exist for every brand/model/year/trim combination the seeded
 * catalog covers would block far more listings than it would help; every
 * field this input takes is a real, directly-editable column on `cars`
 * itself (docs/DATABASE.md §4.4), matching carSchema's own field list.
 */
export async function createDraftCar(input: CarCreateInput): Promise<Car> {
  const { data, error } = await supabase
    .from('cars')
    .insert({
      showroom_id: input.showroomId,
      branch_id: input.branchId,
      created_by: input.createdBy,
      brand_id: input.brandId,
      model_id: input.modelId,
      title: input.title,
      description: input.description,
      condition: input.condition,
      year: input.year,
      mileage_km: input.mileageKm,
      price_amount: input.priceAmount,
      price_currency: input.priceCurrency as CurrencyEnum,
      is_price_negotiable: input.isPriceNegotiable,
      exterior_color: input.exteriorColor,
      interior_color: input.interiorColor,
      vin: input.vin,
      fuel_type: input.fuelType,
      transmission: input.transmission,
      drivetrain: input.drivetrain,
      body_type: input.bodyType,
    })
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export type CarUpdateInput = Partial<Omit<CarCreateInput, 'createdBy'>>;

/** Only ever sends the columns the caller actually set -- Supabase's Update type rejects excess/mistyped keys, so this is built as a real CarUpdate object (each key optional-undefined by default) rather than a loosely-typed Record a caller could accidentally widen. */
export async function updateCar(carId: string, input: CarUpdateInput): Promise<Car> {
  const updates: CarUpdate = {
    showroom_id: input.showroomId,
    branch_id: input.branchId,
    brand_id: input.brandId,
    model_id: input.modelId,
    title: input.title,
    description: input.description,
    condition: input.condition,
    year: input.year,
    mileage_km: input.mileageKm,
    price_amount: input.priceAmount,
    price_currency: input.priceCurrency as CurrencyEnum | undefined,
    is_price_negotiable: input.isPriceNegotiable,
    exterior_color: input.exteriorColor,
    interior_color: input.interiorColor,
    vin: input.vin,
    fuel_type: input.fuelType,
    transmission: input.transmission,
    drivetrain: input.drivetrain,
    body_type: input.bodyType,
  };
  // Supabase treats an explicit `undefined` value the same as an omitted
  // key for its own excess-property check, but strips them here anyway so
  // the PATCH body sent over the wire only ever contains real changes.
  for (const key of Object.keys(updates) as (keyof CarUpdate)[]) {
    if (updates[key] === undefined) delete updates[key];
  }

  const { data, error } = await supabase
    .from('cars')
    .update(updates)
    .eq('id', carId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

/**
 * Every dealer-reachable edge in the listing lifecycle (§8 of
 * docs/DATABASE.md) is a single-column status update -- validate_car_status_
 * transition() (extended by 20260816092600 for the subscription cap) is the
 * real authority on which edges are legal, this never re-derives the graph
 * client-side.
 */
export async function updateCarStatus(carId: string, status: ListingStatusEnum): Promise<void> {
  const { error } = await supabase.from('cars').update({ status }).eq('id', carId);
  if (error) throw toAppError(error);
}

export async function deleteCar(carId: string): Promise<void> {
  const { error } = await supabase.from('cars').delete().eq('id', carId);
  if (error) throw toAppError(error);
}

export async function setCarFeatures(carId: string, featureIds: string[]): Promise<void> {
  const { error: deleteError } = await supabase
    .from('car_feature_assignments')
    .delete()
    .eq('car_id', carId);
  if (deleteError) throw toAppError(deleteError);

  if (featureIds.length === 0) return;
  const { error: insertError } = await supabase
    .from('car_feature_assignments')
    .insert(featureIds.map((featureId) => ({ car_id: carId, feature_id: featureId })));
  if (insertError) throw toAppError(insertError);
}

export interface CarImagePickerAsset {
  uri: string;
  mimeType?: string | null;
  fileName?: string | null;
}

/** Images are keyed by car_id, matching car-images' own {car_id}/{filename} storage RLS convention (§10 of docs/DATABASE.md) -- position is next-in-line, is_cover true only for a listing's very first image so a new draft is never coverless. */
export async function uploadCarImage(
  carId: string,
  asset: CarImagePickerAsset,
  position: number,
  isCover: boolean,
): Promise<void> {
  const extension = (
    asset.fileName?.split('.').pop() ||
    asset.mimeType?.split('/').pop() ||
    'jpg'
  ).toLowerCase();
  const path = buildStoragePath(carId, buildUniqueFilename(extension));
  await uploadImageAsset('car-images', path, asset.uri, resolveImageContentType(extension));

  const { error } = await supabase
    .from('car_images')
    .insert({ car_id: carId, storage_path: path, position, is_cover: isCover });
  if (error) throw toAppError(error);
}

export async function deleteCarImage(imageId: string, storagePath: string): Promise<void> {
  await deleteStorageObject('car-images', storagePath);
  const { error } = await supabase.from('car_images').delete().eq('id', imageId);
  if (error) throw toAppError(error);
}

/** Persists a full reorder in one round trip -- car_images' own unique (car_id, position) index means positions must be reassigned as a complete set, not one row at a time (an intermediate state could collide with an existing position). */
export async function reorderCarImages(carId: string, orderedImageIds: string[]): Promise<void> {
  const toTempPositions = await Promise.all(
    orderedImageIds.map((imageId, index) =>
      supabase
        .from('car_images')
        .update({ position: -(index + 1) })
        .eq('id', imageId)
        .eq('car_id', carId),
    ),
  );
  const tempError = toTempPositions.find((result) => result.error)?.error;
  if (tempError) throw toAppError(tempError);

  const toFinalPositions = await Promise.all(
    orderedImageIds.map((imageId, index) =>
      supabase.from('car_images').update({ position: index }).eq('id', imageId).eq('car_id', carId),
    ),
  );
  const finalError = toFinalPositions.find((result) => result.error)?.error;
  if (finalError) throw toAppError(finalError);
}

/** car_images_one_cover_idx (§7) allows at most one is_cover=true row per car -- clear the current cover first in its own statement so this never collides with it mid-update. */
export async function setCoverImage(carId: string, imageId: string): Promise<void> {
  const { error: clearError } = await supabase
    .from('car_images')
    .update({ is_cover: false })
    .eq('car_id', carId)
    .eq('is_cover', true);
  if (clearError) throw toAppError(clearError);

  const { error } = await supabase.from('car_images').update({ is_cover: true }).eq('id', imageId);
  if (error) throw toAppError(error);
}
