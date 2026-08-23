import { PUBLIC_LISTING_STATUSES } from '@/constants/statuses';
import { supabase } from '@/lib/supabase';
import type { CarSummary } from '@/types/car';
import type { Promotion } from '@/types/promotion';
import type { Showroom } from '@/types/showroom';
import { toAppError } from '@/utils/errors';

import { attachCoverImages } from './cars.service';
import { listShowroomIdsByGovernorate } from './showrooms.service';

/**
 * Composes the Customer Home feed's sections. Each function here is its own
 * independent query (not one giant Home RPC) so one section failing never
 * takes the rest of the screen down with it -- the screen wraps each in its
 * own QueryBoundary.
 */

/** Promotions table is small (a handful of marketing rows, not a table the "avoid scanning" principle applies to) -- the is_active/time-window check is cheap to finish client-side rather than risk a fragile chained PostgREST .or() filter. */
export async function listActivePromotions(): Promise<Promotion[]> {
  const { data, error } = await supabase
    .from('promotions')
    .select('*')
    .eq('is_active', true)
    .order('sort_order');
  if (error) throw toAppError(error);

  const now = Date.now();
  return (data ?? []).filter((promo) => {
    if (promo.start_at && new Date(promo.start_at).getTime() > now) return false;
    if (promo.end_at && new Date(promo.end_at).getTime() < now) return false;
    return true;
  });
}

export async function listPopularBrands(limit = 8) {
  const { data, error } = await supabase.rpc('popular_brands', { result_limit: limit });
  if (error) throw toAppError(error);
  return data ?? [];
}

export async function listFeaturedCars(limit = 10): Promise<CarSummary[]> {
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .in('status', PUBLIC_LISTING_STATUSES)
    .eq('is_featured', true)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw toAppError(error);
  return attachCoverImages(data ?? []);
}

export async function listVipCars(limit = 10): Promise<CarSummary[]> {
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .in('status', PUBLIC_LISTING_STATUSES)
    .eq('is_vip', true)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw toAppError(error);
  return attachCoverImages(data ?? []);
}

export async function listBestCars(limit = 10): Promise<CarSummary[]> {
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .in('status', PUBLIC_LISTING_STATUSES)
    .eq('is_best', true)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw toAppError(error);
  return attachCoverImages(data ?? []);
}

export async function listNewArrivals(limit = 10): Promise<CarSummary[]> {
  const { data, error } = await supabase
    .from('cars')
    .select('*')
    .in('status', PUBLIC_LISTING_STATUSES)
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw toAppError(error);
  return attachCoverImages(data ?? []);
}

export async function listNearbyShowrooms(governorate: string, limit = 10): Promise<Showroom[]> {
  const showroomIds = await listShowroomIdsByGovernorate(governorate);
  if (showroomIds.length === 0) return [];

  const { data, error } = await supabase
    .from('showrooms')
    .select('*')
    .eq('status', 'APPROVED')
    .in('id', showroomIds)
    .order('is_featured', { ascending: false })
    .limit(limit);
  if (error) throw toAppError(error);
  return data ?? [];
}

/**
 * Recommended = published cars from a showroom with a presence in the
 * customer's selected governorate (manual location selector), narrowed to
 * recently-viewed brands when that signal exists. An honest, fully
 * inspectable rule -- never presented as "AI" anywhere in the UI. Returning
 * zero rows (no local showroom, or none of the recent brands stock locally)
 * is a legitimate, expected outcome, not an error -- the screen's own empty
 * state covers it.
 */
export async function listRecommendedCars(
  governorate: string,
  recentBrandIds: string[],
  limit = 10,
): Promise<CarSummary[]> {
  const showroomIds = await listShowroomIdsByGovernorate(governorate);
  if (showroomIds.length === 0) return [];

  let query = supabase
    .from('cars')
    .select('*')
    .in('status', PUBLIC_LISTING_STATUSES)
    .in('showroom_id', showroomIds);
  if (recentBrandIds.length > 0) query = query.in('brand_id', recentBrandIds);

  const { data, error } = await query
    .order('published_at', { ascending: false, nullsFirst: false })
    .limit(limit);
  if (error) throw toAppError(error);
  return attachCoverImages(data ?? []);
}
