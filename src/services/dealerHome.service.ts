import { supabase } from '@/lib/supabase';
import { listMatchedCarRequests } from '@/services/carRequests.service';
import { attachCoverImages } from '@/services/cars.service';
import type { CarSummary } from '@/types/car';
import { toAppError } from '@/utils/errors';

export interface DealerKpis {
  activeVehicles: number;
  pendingVehicles: number;
  upcomingAppointments: number;
  newCarRequests: number;
}

/** Every count here is a real column/row count -- no invented metric, per §15's own instruction. */
export async function getDealerKpis(showroomIds: string[]): Promise<DealerKpis> {
  if (showroomIds.length === 0) {
    return { activeVehicles: 0, pendingVehicles: 0, upcomingAppointments: 0, newCarRequests: 0 };
  }

  const [activeResult, pendingResult, appointmentsResult, newRequests] = await Promise.all([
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
    supabase
      .from('appointments')
      .select('id', { count: 'exact', head: true })
      .in('showroom_id', showroomIds)
      .in('status', ['PENDING', 'CONFIRMED', 'RESCHEDULED'])
      .gte('scheduled_for', new Date().toISOString()),
    // Reuses the Car Request Center's own "new" definition (matched, not yet
    // responded) rather than re-deriving the match/response join here too.
    listMatchedCarRequests(showroomIds, 'new'),
  ]);
  if (activeResult.error) throw toAppError(activeResult.error);
  if (pendingResult.error) throw toAppError(pendingResult.error);
  if (appointmentsResult.error) throw toAppError(appointmentsResult.error);

  return {
    activeVehicles: activeResult.count ?? 0,
    pendingVehicles: pendingResult.count ?? 0,
    upcomingAppointments: appointmentsResult.count ?? 0,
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

export type DealerActivityType =
  'VEHICLE_APPROVED' | 'VEHICLE_REJECTED' | 'APPOINTMENT_CONFIRMED' | 'APPOINTMENT_CANCELLED';

export interface DealerActivityItem {
  type: DealerActivityType;
  entityId: string;
  title: string;
  occurredAt: string;
}

/**
 * audit_logs is admin-only to SELECT (RLS §6) -- a dealer can't read it, so
 * "recent activity" is derived straight from the entities the dealer
 * already owns visibility of: cars.reviewed_at/rejection_reason and
 * appointments.confirmed_at/cancelled_at. Subscription/payment activity
 * intentionally isn't merged into this feed -- Phase I's Subscription/
 * Billing screens are its own dedicated home, and there's no payment
 * gateway in this environment producing any real rows to show yet anyway.
 */
export async function getRecentActivity(
  showroomIds: string[],
  limit = 10,
): Promise<DealerActivityItem[]> {
  if (showroomIds.length === 0) return [];

  const [reviewedCarsResult, appointmentEventsResult] = await Promise.all([
    supabase
      .from('cars')
      .select('id, title, status, reviewed_at')
      .in('showroom_id', showroomIds)
      .not('reviewed_at', 'is', null)
      .order('reviewed_at', { ascending: false })
      .limit(limit),
    supabase
      .from('appointments')
      .select('id, status, confirmed_at, cancelled_at, scheduled_for')
      .in('showroom_id', showroomIds)
      .or('confirmed_at.not.is.null,cancelled_at.not.is.null')
      .order('updated_at', { ascending: false })
      .limit(limit),
  ]);
  if (reviewedCarsResult.error) throw toAppError(reviewedCarsResult.error);
  if (appointmentEventsResult.error) throw toAppError(appointmentEventsResult.error);

  const carItems: DealerActivityItem[] = (reviewedCarsResult.data ?? []).map((car) => ({
    type: car.status === 'REJECTED' ? 'VEHICLE_REJECTED' : 'VEHICLE_APPROVED',
    entityId: car.id,
    title: car.title,
    occurredAt: car.reviewed_at as string,
  }));

  const appointmentItems: DealerActivityItem[] = (appointmentEventsResult.data ?? [])
    .filter((appointment) => appointment.confirmed_at || appointment.cancelled_at)
    .map((appointment) => ({
      type: appointment.cancelled_at ? 'APPOINTMENT_CANCELLED' : 'APPOINTMENT_CONFIRMED',
      entityId: appointment.id,
      title: appointment.scheduled_for,
      occurredAt: (appointment.cancelled_at ?? appointment.confirmed_at) as string,
    }));

  return [...carItems, ...appointmentItems]
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())
    .slice(0, limit);
}
