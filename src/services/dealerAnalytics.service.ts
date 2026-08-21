import {
  APPOINTMENT_STATUSES,
  CAR_REQUEST_RESPONSE_STATUSES,
  LISTING_STATUSES,
  type AppointmentStatus,
  type CarRequestResponseStatus,
  type ListingStatus,
} from '@/constants/statuses';
import { supabase } from '@/lib/supabase';
import { toAppError } from '@/utils/errors';

function zeroFilled<K extends string>(keys: readonly K[]): Record<K, number> {
  return Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
}

export interface VehicleAnalytics {
  byStatus: Record<ListingStatus, number>;
  totalViews: number;
  totalFavorites: number;
  totalInquiries: number;
}

/**
 * Plain RLS-scoped client queries against the dealer's own showroom ids --
 * unlike the admin analytics module (20260816092100), this never needs a
 * SECURITY DEFINER RPC, because a dealer viewing their own inventory's
 * status/engagement numbers never crosses an ownership boundary the way
 * platform-wide admin analytics does (cars_select already lets a showroom
 * member read every column of their own showroom's cars, §6). Status
 * breakdowns are zero-filled (every ListingStatus present, even at 0)
 * rather than sparse, mirroring the admin analytics module's own
 * analytics_zero_filled_counts() convention.
 */
export async function getVehicleAnalytics(showroomIds: string[]): Promise<VehicleAnalytics> {
  const byStatus = zeroFilled(LISTING_STATUSES);
  if (showroomIds.length === 0) {
    return { byStatus, totalViews: 0, totalFavorites: 0, totalInquiries: 0 };
  }

  const { data, error } = await supabase
    .from('cars')
    .select('status, view_count, favorite_count, inquiry_count')
    .in('showroom_id', showroomIds);
  if (error) throw toAppError(error);

  let totalViews = 0;
  let totalFavorites = 0;
  let totalInquiries = 0;
  for (const car of data ?? []) {
    byStatus[car.status] += 1;
    totalViews += car.view_count;
    totalFavorites += car.favorite_count;
    totalInquiries += car.inquiry_count;
  }

  return { byStatus, totalViews, totalFavorites, totalInquiries };
}

export interface AppointmentAnalytics {
  byStatus: Record<AppointmentStatus, number>;
  total: number;
}

export async function getAppointmentAnalytics(
  showroomIds: string[],
): Promise<AppointmentAnalytics> {
  const byStatus = zeroFilled(APPOINTMENT_STATUSES);
  if (showroomIds.length === 0) return { byStatus, total: 0 };

  const { data, error } = await supabase
    .from('appointments')
    .select('status')
    .in('showroom_id', showroomIds);
  if (error) throw toAppError(error);

  for (const appointment of data ?? []) {
    byStatus[appointment.status] += 1;
  }

  return { byStatus, total: data?.length ?? 0 };
}

export interface CarRequestAnalytics {
  totalMatched: number;
  byResponseStatus: Record<CarRequestResponseStatus, number>;
}

/**
 * totalMatched counts car_request_matches rows (every request this showroom
 * was ever surfaced for by run_car_request_matching()), independent of
 * whether a response was ever sent -- byResponseStatus only covers matches
 * this showroom actually acted on, so totalMatched >= sum(byResponseStatus)
 * by construction, not a bug.
 */
export async function getCarRequestAnalytics(showroomIds: string[]): Promise<CarRequestAnalytics> {
  const byResponseStatus = zeroFilled(CAR_REQUEST_RESPONSE_STATUSES);
  if (showroomIds.length === 0) return { totalMatched: 0, byResponseStatus };

  const [matchesResult, responsesResult] = await Promise.all([
    supabase
      .from('car_request_matches')
      .select('id', { count: 'exact', head: true })
      .in('showroom_id', showroomIds),
    supabase.from('car_request_responses').select('status').in('showroom_id', showroomIds),
  ]);
  if (matchesResult.error) throw toAppError(matchesResult.error);
  if (responsesResult.error) throw toAppError(responsesResult.error);

  for (const response of responsesResult.data ?? []) {
    byResponseStatus[response.status] += 1;
  }

  return { totalMatched: matchesResult.count ?? 0, byResponseStatus };
}
