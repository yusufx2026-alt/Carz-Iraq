import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────

export type ShowroomStatus = 'PENDING' | 'APPROVED' | 'SUSPENDED' | 'REJECTED';
export type ShowroomSortKey = 'newest' | 'oldest' | 'name_asc' | 'name_desc';
export type ShowroomStatusFilter = ShowroomStatus | 'all';

export interface Showroom {
  id: string;
  name: string;
  status: ShowroomStatus;
  dealer_id: string;
  logo_url: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  dealer_business_name?: string;
  branch_count?: number;
  vehicle_count?: number;
}

export interface ShowroomListParams {
  search: string;
  status: ShowroomStatusFilter;
  sort: ShowroomSortKey;
  page: number;
  pageSize: number;
}

export interface ShowroomListResult {
  rows: Showroom[];
  totalCount: number;
}

const SORT_MAP: Record<ShowroomSortKey, { column: string; ascending: boolean }> = {
  newest: { column: 'created_at', ascending: false },
  oldest: { column: 'created_at', ascending: true },
  name_asc: { column: 'name', ascending: true },
  name_desc: { column: 'name', ascending: false },
};

// ─── Queries ──────────────────────────────────────────────────────────────────

export async function getShowrooms(params: ShowroomListParams): Promise<ShowroomListResult> {
  let query = supabase
    .from('showrooms')
    .select(
      `
      *,
      dealers!dealer_id (business_name)
    `,
      { count: 'exact' },
    );

  if (params.status !== 'all') {
    query = query.eq('status', params.status);
  }

  const term = params.search.trim();
  if (term) {
    query = query.ilike('name', `%${term}%`);
  }

  const sortConfig = SORT_MAP[params.sort];
  query = query
    .order(sortConfig.column, { ascending: sortConfig.ascending })
    .range(params.page * params.pageSize, (params.page + 1) * params.pageSize - 1);

  const { data, error, count } = await query;
  if (error) throw toAppError(error);

  const rows: Showroom[] = (data ?? []).map((row: Record<string, unknown>) => {
    const dealer = row['dealers'] as { business_name?: string } | null;
    return {
      ...(row as Omit<Showroom, 'dealer_business_name' | 'branch_count' | 'vehicle_count'>),
      dealer_business_name: dealer?.business_name ?? undefined,
    };
  });

  return { rows, totalCount: count ?? 0 };
}

export async function getShowroom(id: string): Promise<Showroom> {
  const [showroomRes, branchCount, vehicleCount] = await Promise.all([
    supabase
      .from('showrooms')
      .select(
        `
        *,
        dealers!dealer_id (business_name)
      `,
      )
      .eq('id', id)
      .single(),
    supabase
      .from('showroom_branches')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', id),
    supabase
      .from('cars')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', id)
      .eq('status', 'PUBLISHED'),
  ]);

  if (showroomRes.error) throw toAppError(showroomRes.error);

  const row = showroomRes.data as Record<string, unknown>;
  const dealer = row['dealers'] as { business_name?: string } | null;

  return {
    ...(row as Omit<Showroom, 'dealer_business_name' | 'branch_count' | 'vehicle_count'>),
    dealer_business_name: dealer?.business_name ?? undefined,
    branch_count: branchCount.count ?? 0,
    vehicle_count: vehicleCount.count ?? 0,
  };
}
