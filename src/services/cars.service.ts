import { PUBLIC_LISTING_STATUSES } from '@/constants/statuses';
import { supabase } from '@/lib/supabase';
import type { CarWithMedia } from '@/types/car';
import { toAppError } from '@/utils/errors';

export interface CarListFilters {
  query?: string;
  brandId?: string;
  modelId?: string;
  priceMin?: number;
  priceMax?: number;
}

/** Public storefront listing: only ever returns publicly-visible statuses -- mirrors the cars_select RLS policy, not a substitute for it. */
export async function listPublishedCars(filters: CarListFilters = {}) {
  let request = supabase
    .from('cars')
    .select('*')
    .in('status', PUBLIC_LISTING_STATUSES)
    .order('created_at', { ascending: false });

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

  const { data, error } = await request;
  if (error) throw toAppError(error);
  return data;
}

export async function getCarById(carId: string): Promise<CarWithMedia> {
  const [carResult, imagesResult, videosResult] = await Promise.all([
    supabase.from('cars').select('*').eq('id', carId).single(),
    supabase.from('car_images').select('*').eq('car_id', carId).order('position'),
    supabase.from('car_videos').select('*').eq('car_id', carId).order('position'),
  ]);

  if (carResult.error) throw toAppError(carResult.error);
  if (imagesResult.error) throw toAppError(imagesResult.error);
  if (videosResult.error) throw toAppError(videosResult.error);

  // Supabase increments this via an RPC (not a direct UPDATE) so viewing a
  // listing doesn't require write access to the whole `cars` row -- see
  // increment_car_view() in supabase/migrations/20260816090500_cars.sql.
  void supabase.rpc('increment_car_view', { target_car_id: carId });

  return { ...carResult.data, images: imagesResult.data, videos: videosResult.data };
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
