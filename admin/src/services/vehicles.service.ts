import type {
  BodyTypeEnum,
  FuelTypeEnum,
  ListingStatusEnum,
  TransmissionTypeEnum,
} from '@/types/database.types';
import type { Dealer, Showroom, ShowroomBranch } from '@/types/dealer';
import type { Brand, Car, CarImage, CarVariant, CarVideo, Model } from '@/types/vehicle';
import { toAppError } from '@/utils/errors';

import { getPublicUrl } from '@/lib/storage';
import { supabase } from '@/lib/supabase';

/** Populates the Brand filter -- a small, bounded reference list (unlike dealers/showrooms, which can run into the hundreds and aren't offered as filters for that reason, see getVehicles()). */
export async function getActiveBrands(): Promise<Brand[]> {
  const { data, error } = await supabase
    .from('brands')
    .select('*')
    .eq('is_active', true)
    .order('name');
  if (error) throw toAppError(error);
  return data ?? [];
}

export type VehicleListStatusFilter = ListingStatusEnum | 'all';
export type VehicleListSortKey =
  | 'newest'
  | 'oldest'
  | 'price_low_high'
  | 'price_high_low'
  | 'year_newest'
  | 'year_oldest'
  | 'most_viewed'
  | 'recently_updated';

export interface VehicleListParams {
  search: string;
  status: VehicleListStatusFilter;
  brandId: string | 'all';
  bodyType: BodyTypeEnum | 'all';
  fuelType: FuelTypeEnum | 'all';
  transmission: TransmissionTypeEnum | 'all';
  priceMin: number | null;
  priceMax: number | null;
  yearMin: number | null;
  yearMax: number | null;
  sort: VehicleListSortKey;
  page: number;
  pageSize: number;
}

export interface VehicleListRow {
  car: Car;
  brandName: string | null;
  modelName: string | null;
  dealerName: string | null;
  showroomName: string | null;
  coverImageUrl: string | null;
}

export interface VehicleListResult {
  rows: VehicleListRow[];
  totalCount: number;
}

const SORT_MAP: Record<
  VehicleListSortKey,
  {
    column: 'created_at' | 'price_amount' | 'year' | 'view_count' | 'updated_at';
    ascending: boolean;
  }
> = {
  newest: { column: 'created_at', ascending: false },
  oldest: { column: 'created_at', ascending: true },
  price_low_high: { column: 'price_amount', ascending: true },
  price_high_low: { column: 'price_amount', ascending: false },
  year_newest: { column: 'year', ascending: false },
  year_oldest: { column: 'year', ascending: true },
  // "Only provide Most Viewed if view tracking actually exists" (Prompt 19
  // §10) -- cars.view_count is a real, already-maintained counter (§9 of
  // docs/DATABASE.md), so this is a legitimate sort, not invented analytics.
  most_viewed: { column: 'view_count', ascending: false },
  recently_updated: { column: 'updated_at', ascending: false },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizeForOrFilter(term: string): string {
  return term.replace(/[,()]/g, '');
}

/**
 * Search covers title and VIN directly on `cars`, plus an exact-ID match
 * when the term looks like a UUID -- it deliberately does not also search
 * brand/model/dealer/showroom names (Prompt 19 §8 lists all of these), the
 * same disproportionate-for-this-phase call `dealers.service.ts`'s
 * getDealers() already made for showroom-name/raw-ID search.
 */
export async function getVehicles(params: VehicleListParams): Promise<VehicleListResult> {
  let query = supabase.from('cars').select('*', { count: 'exact' });

  if (params.status !== 'all') query = query.eq('status', params.status);
  if (params.brandId !== 'all') query = query.eq('brand_id', params.brandId);
  if (params.bodyType !== 'all') query = query.eq('body_type', params.bodyType);
  if (params.fuelType !== 'all') query = query.eq('fuel_type', params.fuelType);
  if (params.transmission !== 'all') query = query.eq('transmission', params.transmission);
  if (params.priceMin != null) query = query.gte('price_amount', params.priceMin);
  if (params.priceMax != null) query = query.lte('price_amount', params.priceMax);
  if (params.yearMin != null) query = query.gte('year', params.yearMin);
  if (params.yearMax != null) query = query.lte('year', params.yearMax);

  const term = params.search.trim();
  if (term) {
    const sanitized = sanitizeForOrFilter(term);
    const orParts = [`title.ilike.%${sanitized}%`, `vin.ilike.%${sanitized}%`];
    if (UUID_RE.test(term)) orParts.push(`id.eq.${term}`);
    query = query.or(orParts.join(','));
  }

  const sort = SORT_MAP[params.sort];
  query = query.order(sort.column, { ascending: sort.ascending });

  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data: cars, error, count } = await query;
  if (error) throw toAppError(error);
  if (!cars || cars.length === 0) return { rows: [], totalCount: count ?? 0 };

  const showroomIds = [...new Set(cars.map((car) => car.showroom_id))];
  const brandIds = [...new Set(cars.map((car) => car.brand_id))];
  const modelIds = [...new Set(cars.map((car) => car.model_id))];
  const carIds = cars.map((car) => car.id);

  const [showroomsResult, brandsResult, modelsResult, coverImagesResult] = await Promise.all([
    supabase.from('showrooms').select('id, name, dealer_id').in('id', showroomIds),
    supabase.from('brands').select('id, name').in('id', brandIds),
    supabase.from('models').select('id, name').in('id', modelIds),
    supabase
      .from('car_images')
      .select('car_id, storage_path')
      .in('car_id', carIds)
      .eq('is_cover', true),
  ]);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);
  if (brandsResult.error) throw toAppError(brandsResult.error);
  if (modelsResult.error) throw toAppError(modelsResult.error);
  if (coverImagesResult.error) throw toAppError(coverImagesResult.error);

  const dealerIds = [...new Set(showroomsResult.data.map((showroom) => showroom.dealer_id))];
  const dealersResult = await supabase
    .from('dealers')
    .select('id, business_name')
    .in('id', dealerIds);
  if (dealersResult.error) throw toAppError(dealersResult.error);

  const showroomById = new Map(showroomsResult.data.map((showroom) => [showroom.id, showroom]));
  const dealerById = new Map(dealersResult.data.map((dealer) => [dealer.id, dealer]));
  const brandById = new Map(brandsResult.data.map((brand) => [brand.id, brand]));
  const modelById = new Map(modelsResult.data.map((model) => [model.id, model]));
  const coverPathByCarId = new Map(
    coverImagesResult.data.map((image) => [image.car_id, image.storage_path]),
  );

  const rows: VehicleListRow[] = cars.map((car) => {
    const showroom = showroomById.get(car.showroom_id);
    const dealer = showroom ? dealerById.get(showroom.dealer_id) : undefined;
    const coverPath = coverPathByCarId.get(car.id);
    return {
      car,
      brandName: brandById.get(car.brand_id)?.name ?? null,
      modelName: modelById.get(car.model_id)?.name ?? null,
      dealerName: dealer?.business_name ?? null,
      showroomName: showroom?.name ?? null,
      coverImageUrl: coverPath ? getPublicUrl('car-images', coverPath) : null,
    };
  });

  return { rows, totalCount: count ?? 0 };
}

export interface VehicleStatistics {
  total: number;
  pendingReview: number;
  approved: number;
  rejected: number;
  reserved: number;
  sold: number;
  suspended: number;
  archived: number;
}

export async function getVehicleStatistics(): Promise<VehicleStatistics> {
  const headCount = () => supabase.from('cars').select('*', { count: 'exact', head: true });

  const [total, pendingReview, approved, rejected, reserved, sold, suspended, archived] =
    await Promise.all([
      headCount(),
      headCount().eq('status', 'PENDING_REVIEW'),
      headCount().eq('status', 'APPROVED'),
      headCount().eq('status', 'REJECTED'),
      headCount().eq('status', 'RESERVED'),
      headCount().eq('status', 'SOLD'),
      headCount().eq('status', 'SUSPENDED'),
      headCount().eq('status', 'ARCHIVED'),
    ]);

  for (const result of [
    total,
    pendingReview,
    approved,
    rejected,
    reserved,
    sold,
    suspended,
    archived,
  ]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    total: total.count ?? 0,
    pendingReview: pendingReview.count ?? 0,
    approved: approved.count ?? 0,
    rejected: rejected.count ?? 0,
    reserved: reserved.count ?? 0,
    sold: sold.count ?? 0,
    suspended: suspended.count ?? 0,
    archived: archived.count ?? 0,
  };
}

export interface VehicleDetail {
  car: Car;
  brand: Brand | null;
  model: Model | null;
  variant: CarVariant | null;
  showroom: Showroom | null;
  branch: ShowroomBranch | null;
  dealer: Dealer | null;
  images: CarImage[];
  videos: CarVideo[];
}

export async function getVehicle(carId: string): Promise<VehicleDetail> {
  const { data: car, error } = await supabase.from('cars').select('*').eq('id', carId).single();
  if (error) throw toAppError(error);

  const [brandResult, modelResult, showroomResult, imagesResult, videosResult] = await Promise.all([
    supabase.from('brands').select('*').eq('id', car.brand_id).maybeSingle(),
    supabase.from('models').select('*').eq('id', car.model_id).maybeSingle(),
    supabase.from('showrooms').select('*').eq('id', car.showroom_id).maybeSingle(),
    supabase.from('car_images').select('*').eq('car_id', carId).order('position'),
    supabase.from('car_videos').select('*').eq('car_id', carId).order('position'),
  ]);
  for (const result of [brandResult, modelResult, showroomResult, imagesResult, videosResult]) {
    if (result.error) throw toAppError(result.error);
  }

  // variant_id/branch_id are both nullable -- only queried when actually set,
  // rather than folded into the Promise.all above where a conditional branch
  // would need to fake a matching PostgrestResponse shape.
  let variant: CarVariant | null = null;
  if (car.variant_id) {
    const { data, error: variantError } = await supabase
      .from('car_variants')
      .select('*')
      .eq('id', car.variant_id)
      .maybeSingle();
    if (variantError) throw toAppError(variantError);
    variant = data;
  }

  let branch: ShowroomBranch | null = null;
  if (car.branch_id) {
    const { data, error: branchError } = await supabase
      .from('showroom_branches')
      .select('*')
      .eq('id', car.branch_id)
      .maybeSingle();
    if (branchError) throw toAppError(branchError);
    branch = data;
  }

  let dealer: Dealer | null = null;
  if (showroomResult.data) {
    const { data, error: dealerError } = await supabase
      .from('dealers')
      .select('*')
      .eq('id', showroomResult.data.dealer_id)
      .maybeSingle();
    if (dealerError) throw toAppError(dealerError);
    dealer = data;
  }

  return {
    car,
    brand: brandResult.data,
    model: modelResult.data,
    variant,
    showroom: showroomResult.data,
    branch,
    dealer,
    images: imagesResult.data ?? [],
    videos: videosResult.data ?? [],
  };
}

export interface VehicleActivityEntry {
  id: string;
  action: string;
  entity_type: string;
  metadata: unknown;
  created_at: string;
}

/** Doubles as the "Review History" (Prompt 19 §23): audit_car_status_change() logs every status transition generically, so this needs no separate history table. */
export async function getVehicleActivity(carId: string): Promise<VehicleActivityEntry[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, action, entity_type, metadata, created_at')
    .eq('entity_id', carId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw toAppError(error);
  return data ?? [];
}

// ----------------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------------
// Every one of these is a plain cars UPDATE through the existing RLS policy +
// validate_car_status_transition() trigger (docs/DATABASE.md §8) -- the
// trigger is the single source of truth for which edges exist and which
// require SUPER_ADMIN, so there is nothing left for the client to enforce.

async function setVehicleStatus(
  carId: string,
  status: ListingStatusEnum,
  reason?: string,
): Promise<Car> {
  const update: { status: ListingStatusEnum; rejection_reason?: string } = { status };
  if (reason) update.rejection_reason = reason;

  const { data, error } = await supabase
    .from('cars')
    .update(update)
    .eq('id', carId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export const approveVehicle = (carId: string) => setVehicleStatus(carId, 'APPROVED');
export const rejectVehicle = (carId: string, reason: string) =>
  setVehicleStatus(carId, 'REJECTED', reason);
export const suspendVehicle = (carId: string, reason: string) =>
  setVehicleStatus(carId, 'SUSPENDED', reason);
// Restoring always returns directly to PUBLISHED (the one consistent rule
// Prompt 19 §25 asks for): suspension doesn't imply the listing content
// itself needs re-review -- only a DRAFT edit re-enters PENDING_REVIEW,
// via the dealer's own existing REJECTED -> DRAFT -> resubmit flow.
export const restoreVehicle = (carId: string) => setVehicleStatus(carId, 'PUBLISHED');
export const archiveVehicle = (carId: string) => setVehicleStatus(carId, 'ARCHIVED');

/**
 * Bulk approve/reject (Prompt 33 Phase M): a single `.in('id', ...)` UPDATE
 * through the exact same RLS policy + validate_car_status_transition()
 * trigger as the single-row actions above -- there is no separate bulk
 * authorization path. The trigger fires per-row, so a selection mixing
 * eligible and ineligible rows fails the whole statement atomically rather
 * than partially applying; VehiclesPage only enables these actions once
 * every selected row is already PENDING_REVIEW, so that failure mode is a
 * defense in depth, not the expected path.
 */
export async function bulkApproveVehicles(carIds: string[]): Promise<void> {
  const { error } = await supabase.from('cars').update({ status: 'APPROVED' }).in('id', carIds);
  if (error) throw toAppError(error);
}

export async function bulkRejectVehicles(carIds: string[], reason: string): Promise<void> {
  const { error } = await supabase
    .from('cars')
    .update({ status: 'REJECTED', rejection_reason: reason })
    .in('id', carIds);
  if (error) throw toAppError(error);
}
