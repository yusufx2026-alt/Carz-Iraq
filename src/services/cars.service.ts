import { PUBLIC_LISTING_STATUSES } from '@/constants/statuses';
import { supabase } from '@/lib/supabase';
import type { Car, CarInsert, CarUpdate, CarWithMedia } from '@/types/car';
import type {
  BodyTypeEnum,
  ConditionTypeEnum,
  FuelTypeEnum,
  ListingStatusEnum,
  TransmissionTypeEnum,
} from '@/types/database.types';
import { toAppError } from '@/utils/errors';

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
  bodyType?: BodyTypeEnum;
  fuelType?: FuelTypeEnum;
  transmission?: TransmissionTypeEnum;
  condition?: ConditionTypeEnum;
  city?: string;
  sortBy?: 'newest' | 'price_asc' | 'price_desc' | 'year_desc' | 'mileage_asc';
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

export async function getCarById(carId: string): Promise<CarWithMedia> {
  const [carResult, imagesResult, videosResult] = await Promise.all([
    supabase
      .from('cars')
      .select(`
        *,
        showroom:showrooms(id, name, logo_url, phone, whatsapp_number, rating_average, description)
      `)
      .eq('id', carId)
      .single(),
    supabase.from('car_images').select('*').eq('car_id', carId).order('position'),
    supabase.from('car_videos').select('*').eq('car_id', carId).order('position'),
  ]);

  if (carResult.error) throw toAppError(carResult.error);
  if (imagesResult.error) throw toAppError(imagesResult.error);
  if (videosResult.error) throw toAppError(videosResult.error);

  void supabase.rpc('increment_car_view', { target_car_id: carId });

  return { ...carResult.data, images: imagesResult.data, videos: videosResult.data };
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

export async function updateCarStatus(
  carId: string,
  status: ListingStatusEnum,
): Promise<Car> {
  const updates: CarUpdate = { status };
  if (status === 'SOLD') {
    updates.sold_at = new Date().toISOString();
  }
  if (status === 'PUBLISHED') {
    updates.published_at = new Date().toISOString();
  }
  return updateCarListing(carId, updates);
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
