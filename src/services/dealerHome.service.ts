import { supabase } from '@/lib/supabase';
import { listMatchedCarRequests } from '@/services/carRequests.service';
import { attachCoverImages } from '@/services/cars.service';
import type { CarSummary } from '@/types/car';
import { toAppError } from '@/utils/errors';

export interface DealerKpis {
  activeVehicles: number;
  pendingVehicles: number;
  newCarRequests: number;
}

/** Every count here is a real column/row count -- no invented metric. */
export async function getDealerKpis(showroomIds: string[]): Promise<DealerKpis> {
  if (showroomIds.length === 0) {
    return { activeVehicles: 0, pendingVehicles: 0, newCarRequests: 0 };
  }

  const [activeResult, pendingResult, newRequests] = await Promise.all([
    supabase
      .from('cars')
      .select('id', { count: 'exact', head: true })
      .in('showroom_id', showroomIds)
      .eq('status', 'PUBLISHED'),
    supabase
      .from('cars')
      .select('id', { count: 'exact', head: true })
      .in('showroom_id', showroomIds)
      .eq('status', 'PENDING_REVIEW'),
    // Reuses the Car Request Center's own "new" definition (matched, not yet
    // responded) rather than re-deriving the match/response join here too.
    listMatchedCarRequests(showroomIds, 'new'),
  ]);
  if (activeResult.error) throw toAppError(activeResult.error);
  if (pendingResult.error) throw toAppError(pendingResult.error);

  return {
    activeVehicles: activeResult.count ?? 0,
    pendingVehicles: pendingResult.count ?? 0,
    newCarRequests: newRequests.length,
  };
}

export interface VehiclePerformance {
  mostViewed: CarSummary[];
  mostSaved: CarSummary[];
  recentlyAdded: CarSummary[];
}

export async function getVehiclePerformance(showroomIds: string[]): Promise<VehiclePerformance> {
  if (showroomIds.length === 0) return { mostViewed: [], mostSaved: [], recentlyAdded: [] };

  const [viewedResult, savedResult, recentResult] = await Promise.all([
    supabase
      .from('cars')
      .select('*')
      .in('showroom_id', showroomIds)
      .order('view_count', { ascending: false })
      .limit(5),
    supabase
      .from('cars')
      .select('*')
      .in('showroom_id', showroomIds)
      .order('favorite_count', { ascending: false })
      .limit(5),
    supabase
      .from('cars')
      .select('*')
      .in('showroom_id', showroomIds)
      .order('created_at', { ascending: false })
      .limit(5),
  ]);
  if (viewedResult.error) throw toAppError(viewedResult.error);
  if (savedResult.error) throw toAppError(savedResult.error);
  if (recentResult.error) throw toAppError(recentResult.error);

  const [mostViewed, mostSaved, recentlyAdded] = await Promise.all([
    attachCoverImages(viewedResult.data ?? []),
    attachCoverImages(savedResult.data ?? []),
    attachCoverImages(recentResult.data ?? []),
  ]);
  return { mostViewed, mostSaved, recentlyAdded };
}

export type DealerActivityType = 'VEHICLE_APPROVED' | 'VEHICLE_REJECTED';

export interface DealerActivityItem {
  type: DealerActivityType;
  entityId: string;
  title: string;
  occurredAt: string;
}

/**
 * audit_logs is admin-only to SELECT (RLS) -- a dealer can't read it, so
 * "recent activity" is derived from cars.reviewed_at. Appointments have been
 * removed from this app, so only vehicle approval/rejection events are shown.
 */
export async function getRecentActivity(
  showroomIds: string[],
  limit = 10,
): Promise<DealerActivityItem[]> {
  if (showroomIds.length === 0) return [];

  const reviewedCarsResult = await supabase
    .from('cars')
    .select('id, title, status, reviewed_at')
    .in('showroom_id', showroomIds)
    .not('reviewed_at', 'is', null)
    .order('reviewed_at', { ascending: false })
    .limit(limit);
  if (reviewedCarsResult.error) throw toAppError(reviewedCarsResult.error);

  return (reviewedCarsResult.data ?? [])
    .map((car) => ({
      type: (car.status === 'REJECTED' ? 'VEHICLE_REJECTED' : 'VEHICLE_APPROVED') as DealerActivityType,
      entityId: car.id,
      title: car.title,
      occurredAt: car.reviewed_at as string,
    }))
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
    .slice(0, limit);
}
