import { getAppointmentConflictCount } from '@/services/appointments.service';
import { supabase } from '@/lib/supabase';
import { toAppError } from '@/utils/errors';

export interface DashboardStats {
  totalUsers: number;
  totalDealers: number;
  totalShowrooms: number;
  totalVehicles: number;
  pendingVehicleReviews: number;
  openReports: number;
  highPriorityReports: number;
  criticalReports: number;
  unassignedReports: number;
  pendingAppointments: number;
  appointmentConflicts: number;
  activeSubscriptions: number;
  openCarRequests: number;
}

/**
 * head: true + count: 'exact' asks Postgres for a row count without ever
 * transferring the rows themselves -- the "efficient Supabase aggregate
 * queries" requirement (Prompt 16 §23), not "download everything and count
 * in React."
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const [
    users,
    dealers,
    showrooms,
    vehicles,
    pendingReviews,
    openReports,
    highPriorityReports,
    criticalReports,
    unassignedReports,
    pendingAppointments,
    appointmentConflicts,
    activeSubscriptions,
    openCarRequests,
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('dealers').select('*', { count: 'exact', head: true }),
    supabase.from('showrooms').select('*', { count: 'exact', head: true }),
    supabase.from('cars').select('*', { count: 'exact', head: true }),
    supabase
      .from('cars')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'PENDING_REVIEW'),
    supabase.from('reports').select('*', { count: 'exact', head: true }).eq('status', 'OPEN'),
    supabase.from('reports').select('*', { count: 'exact', head: true }).eq('priority', 'HIGH'),
    supabase.from('reports').select('*', { count: 'exact', head: true }).eq('priority', 'CRITICAL'),
    supabase.from('reports').select('*', { count: 'exact', head: true }).is('assigned_to', null),
    supabase
      .from('appointments')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'PENDING'),
    getAppointmentConflictCount(),
    supabase
      .from('subscriptions')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'ACTIVE'),
    supabase
      .from('car_requests')
      .select('*', { count: 'exact', head: true })
      .in('status', ['OPEN', 'MATCHING', 'RESPONSES_AVAILABLE']),
  ]);

  for (const result of [
    users,
    dealers,
    showrooms,
    vehicles,
    pendingReviews,
    openReports,
    highPriorityReports,
    criticalReports,
    unassignedReports,
    pendingAppointments,
    activeSubscriptions,
    openCarRequests,
  ]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    totalUsers: users.count ?? 0,
    totalDealers: dealers.count ?? 0,
    totalShowrooms: showrooms.count ?? 0,
    totalVehicles: vehicles.count ?? 0,
    pendingVehicleReviews: pendingReviews.count ?? 0,
    openReports: openReports.count ?? 0,
    highPriorityReports: highPriorityReports.count ?? 0,
    criticalReports: criticalReports.count ?? 0,
    unassignedReports: unassignedReports.count ?? 0,
    pendingAppointments: pendingAppointments.count ?? 0,
    appointmentConflicts,
    activeSubscriptions: activeSubscriptions.count ?? 0,
    openCarRequests: openCarRequests.count ?? 0,
  };
}
