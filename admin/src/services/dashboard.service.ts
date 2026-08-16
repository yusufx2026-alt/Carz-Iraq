import { supabase } from '@/lib/supabase';
import { toAppError } from '@/utils/errors';

export interface DashboardStats {
  totalUsers: number;
  totalDealers: number;
  totalShowrooms: number;
  totalVehicles: number;
  pendingVehicleReviews: number;
}

/**
 * head: true + count: 'exact' asks Postgres for a row count without ever
 * transferring the rows themselves -- the "efficient Supabase aggregate
 * queries" requirement (Prompt 16 §23), not "download everything and count
 * in React."
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const [users, dealers, showrooms, vehicles, pendingReviews] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
    supabase.from('dealers').select('*', { count: 'exact', head: true }),
    supabase.from('showrooms').select('*', { count: 'exact', head: true }),
    supabase.from('cars').select('*', { count: 'exact', head: true }),
    supabase
      .from('cars')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'PENDING_REVIEW'),
  ]);

  for (const result of [users, dealers, showrooms, vehicles, pendingReviews]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    totalUsers: users.count ?? 0,
    totalDealers: dealers.count ?? 0,
    totalShowrooms: showrooms.count ?? 0,
    totalVehicles: vehicles.count ?? 0,
    pendingVehicleReviews: pendingReviews.count ?? 0,
  };
}
