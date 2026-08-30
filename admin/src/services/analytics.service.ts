import type {
  ActivityAnalytics,
  AppointmentAnalytics,
  CarRequestAnalytics,
  DealerAnalytics,
  KpiSummary,
  ReportAnalytics,
  RevenueAnalytics,
  ShowroomAnalytics,
  UserAnalytics,
  VehicleAnalytics,
} from '@/types/analytics';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

// Every function here is a thin wrapper around one SECURITY DEFINER RPC from
// 20260816092100_admin_analytics.sql -- all query logic (aggregation,
// zero-filling, stock-vs-flow scoping, event-based rates) lives in the
// database, never re-derived client-side. Each RPC independently re-checks
// SUPER_ADMIN internally, so a rejected call surfaces as a normal thrown
// AppError, not a silent empty result.

async function callAnalyticsRpc<T>(
  fn:
    | 'analytics_user_stats'
    | 'analytics_dealer_stats'
    | 'analytics_showroom_stats'
    | 'analytics_vehicle_stats'
    | 'analytics_appointment_stats'
    | 'analytics_car_request_stats'
    | 'analytics_report_stats'
    | 'analytics_activity_stats'
    | 'analytics_kpi_summary'
    | 'analytics_revenue_stats',
  dateFrom: Date,
  dateTo: Date,
): Promise<T> {
  const { data, error } = await supabase.rpc(fn, {
    date_from: dateFrom.toISOString(),
    date_to: dateTo.toISOString(),
  });
  if (error) throw toAppError(error);
  return data as T;
}

export async function getUserAnalytics(dateFrom: Date, dateTo: Date): Promise<UserAnalytics> {
  return callAnalyticsRpc<UserAnalytics>('analytics_user_stats', dateFrom, dateTo);
}

export async function getDealerAnalytics(dateFrom: Date, dateTo: Date): Promise<DealerAnalytics> {
  return callAnalyticsRpc<DealerAnalytics>('analytics_dealer_stats', dateFrom, dateTo);
}

export async function getShowroomAnalytics(
  dateFrom: Date,
  dateTo: Date,
): Promise<ShowroomAnalytics> {
  return callAnalyticsRpc<ShowroomAnalytics>('analytics_showroom_stats', dateFrom, dateTo);
}

export async function getVehicleAnalytics(dateFrom: Date, dateTo: Date): Promise<VehicleAnalytics> {
  return callAnalyticsRpc<VehicleAnalytics>('analytics_vehicle_stats', dateFrom, dateTo);
}

export async function getAppointmentAnalytics(
  dateFrom: Date,
  dateTo: Date,
): Promise<AppointmentAnalytics> {
  return callAnalyticsRpc<AppointmentAnalytics>('analytics_appointment_stats', dateFrom, dateTo);
}

export async function getCarRequestAnalytics(
  dateFrom: Date,
  dateTo: Date,
): Promise<CarRequestAnalytics> {
  return callAnalyticsRpc<CarRequestAnalytics>('analytics_car_request_stats', dateFrom, dateTo);
}

export async function getReportAnalytics(dateFrom: Date, dateTo: Date): Promise<ReportAnalytics> {
  return callAnalyticsRpc<ReportAnalytics>('analytics_report_stats', dateFrom, dateTo);
}

export async function getActivityAnalytics(
  dateFrom: Date,
  dateTo: Date,
): Promise<ActivityAnalytics> {
  return callAnalyticsRpc<ActivityAnalytics>('analytics_activity_stats', dateFrom, dateTo);
}

export async function getKpiSummary(dateFrom: Date, dateTo: Date): Promise<KpiSummary> {
  return callAnalyticsRpc<KpiSummary>('analytics_kpi_summary', dateFrom, dateTo);
}

/** SUPER_ADMIN-only (see 20260816092700_admin_billing_and_moderation.sql) -- unlike every other analytics_*_stats() RPC, which just needs is_admin(). */
export async function getRevenueAnalytics(dateFrom: Date, dateTo: Date): Promise<RevenueAnalytics> {
  return callAnalyticsRpc<RevenueAnalytics>('analytics_revenue_stats', dateFrom, dateTo);
}

/**
 * Deliberately narrow, per Prompt 24 §31/§37: "selective Realtime only for
 * critical operational counts (pending reviews, open reports), not full
 * chart refresh." A `reports` or `cars.status` change only invalidates the
 * small, scalar-only KPI summary (which carries open_reports, one of the
 * two named counts) -- never the heavier chart-backing domain queries
 * (analytics_vehicle_stats, analytics_report_stats), which stay on the
 * ordinary staleTime/manual-refresh cadence so trend charts don't jump
 * around on every unrelated write. Mirrors subscribeToOwnNotifications()'s
 * channel/cleanup shape.
 */
export function subscribeToOperationalCounts(onChange: () => void) {
  const channel = supabase
    .channel('admin-analytics-operational-counts')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'reports' }, onChange)
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'cars' }, onChange)
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
