import type {
  DealerVerificationStatusEnum,
  ShowroomStatusEnum,
} from '@/types/database.types';
import type { Profile } from '@/types/profile';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

export type UserListRoleFilter = Profile['role'] | 'all';
export type UserListStatusFilter = Profile['status'] | 'all';
export type UserListSortKey = 'newest' | 'oldest' | 'name_asc' | 'name_desc' | 'last_active';

export interface UserListParams {
  search: string;
  role: UserListRoleFilter;
  status: UserListStatusFilter;
  sort: UserListSortKey;
  page: number;
  pageSize: number;
}

export interface UserListResult {
  rows: Profile[];
  totalCount: number;
}

const SORT_MAP: Record<
  UserListSortKey,
  { column: 'created_at' | 'full_name' | 'last_seen_at'; ascending: boolean }
> = {
  newest: { column: 'created_at', ascending: false },
  oldest: { column: 'created_at', ascending: true },
  name_asc: { column: 'full_name', ascending: true },
  name_desc: { column: 'full_name', ascending: false },
  last_active: { column: 'last_seen_at', ascending: false },
};

/**
 * PostgREST's `.or()` filter string is comma/parenthesis-delimited syntax,
 * not a literal string -- a search term containing either would otherwise
 * corrupt the filter (or be interpreted as additional conditions). Ilike
 * wildcards (%, _) are left alone; treating them as literal wildcards for a
 * live-search box is the expected behavior, not an injection risk.
 */
function sanitizeForOrFilter(term: string): string {
  return term.replace(/[,()]/g, '');
}

/**
 * ILIKE with a leading wildcard can't use a plain b-tree index (only a
 * trailing-wildcard `term%` can); at this app's realistic admin-user-list
 * scale a sequential scan is fine. A pg_trgm GIN index on full_name/email
 * (the extension is already enabled, see docs/DATABASE.md §7) is the next
 * step if this table ever grows large enough for it to matter.
 */
export async function getUsers(params: UserListParams): Promise<UserListResult> {
  let query = supabase.from('profiles').select('*', { count: 'exact' });

  if (params.role !== 'all') query = query.eq('role', params.role);
  if (params.status !== 'all') query = query.eq('status', params.status);

  const term = sanitizeForOrFilter(params.search.trim());
  if (term) {
    query = query.or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
  }

  const sort = SORT_MAP[params.sort];
  query = query.order(sort.column, { ascending: sort.ascending, nullsFirst: false });

  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data, error, count } = await query;
  if (error) throw toAppError(error);
  return { rows: data ?? [], totalCount: count ?? 0 };
}

export async function getUser(userId: string): Promise<Profile> {
  const { data, error } = await supabase.from('profiles').select('*').eq('id', userId).single();
  if (error) throw toAppError(error);
  return data;
}

export interface UserStatistics {
  total: number;
  customers: number;
  dealers: number;
  active: number;
  suspended: number;
}

export async function getUserStatistics(): Promise<UserStatistics> {
  const headCount = () => supabase.from('profiles').select('*', { count: 'exact', head: true });

  const [total, customers, dealers, active, suspended] = await Promise.all([
    headCount(),
    headCount().eq('role', 'CUSTOMER'),
    headCount().eq('role', 'DEALER_OWNER'),
    headCount().eq('status', 'ACTIVE'),
    headCount().eq('status', 'SUSPENDED'),
  ]);

  for (const result of [total, customers, dealers, active, suspended]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    total: total.count ?? 0,
    customers: customers.count ?? 0,
    dealers: dealers.count ?? 0,
    active: active.count ?? 0,
    suspended: suspended.count ?? 0,
  };
}

/**
 * Both go through the same profiles_update_own RLS policy + column-specific
 * prevent_profile_status_abuse() trigger a self-service "deactivate my own
 * account" update would (docs/DATABASE.md §5/§6) -- this is not a
 * privileged bypass, it's an admin exercising the same policy with the
 * "caller is admin" branch it already has. The one thing genuinely specific
 * to this call site is UI-level, not backend: the confirmation dialog +
 * required reason (Prompt 17 §18-20).
 */
export async function suspendUser(userId: string, reason: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ status: 'SUSPENDED', status_reason: reason })
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export async function reactivateUser(userId: string): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .update({ status: 'ACTIVE', status_reason: null })
    .eq('id', userId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export interface UserActivityEntry {
  id: string;
  action: string;
  metadata: unknown;
  created_at: string;
}

/** profile.role_changed / profile.status_changed rows written by audit_profile_role_change() (supabase/migrations/20260816091200_audit_logs.sql). */
export async function getUserActivity(userId: string): Promise<UserActivityEntry[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, action, metadata, created_at')
    .eq('entity_type', 'profile')
    .eq('entity_id', userId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw toAppError(error);
  return data ?? [];
}

export type UserRelations =
  | {
      kind: 'customer';
      favoritesCount: number;
      reportsCount: number;
    }
  | {
      kind: 'dealer';
      dealerId: string | null;
      businessName: string;
      verificationStatus: DealerVerificationStatusEnum;
      showrooms: { id: string; name: string; status: ShowroomStatusEnum }[];
      branchesCount: number;
      vehiclesCount: number;
    }
  | { kind: 'admin' };

async function countWhereIn(
  table: 'showroom_branches' | 'cars',
  showroomIds: string[],
): Promise<number> {
  if (showroomIds.length === 0) return 0;
  const { count, error } = await supabase
    .from(table)
    .select('*', { count: 'exact', head: true })
    .in('showroom_id', showroomIds);
  if (error) throw toAppError(error);
  return count ?? 0;
}

/**
 * A dealer can own more than one showroom (docs/DATABASE.md §4.2); this
 * summarizes across all of them rather than assuming exactly one. This is
 * an overview for the Users module, not the full Dealer management surface
 * -- that's Prompt 18's "View Inventory" / dedicated dealer pages, not
 * built in this phase (see docs/ARCHITECTURE.md §17).
 */
export async function getUserRelations(user: Profile): Promise<UserRelations> {
  if (user.role === 'CUSTOMER') {
    // Two different tables with two different column sets
    const [favorites, reports] = await Promise.all([
      supabase
        .from('favorites')
        .select('*', { count: 'exact', head: true })
        .eq('profile_id', user.id),
      supabase
        .from('reports')
        .select('*', { count: 'exact', head: true })
        .eq('reporter_id', user.id),
    ]);
    for (const result of [favorites, reports]) {
      if (result.error) throw toAppError(result.error);
    }
    return {
      kind: 'customer',
      favoritesCount: favorites.count ?? 0,
      reportsCount: reports.count ?? 0,
    };
  }

  if (user.role === 'DEALER_OWNER') {
    const { data: dealer, error: dealerError } = await supabase
      .from('dealers')
      .select('id, business_name, verification_status')
      .eq('owner_id', user.id)
      .maybeSingle();
    if (dealerError) throw toAppError(dealerError);
    if (!dealer) {
      return {
        kind: 'dealer',
        dealerId: null,
        businessName: '',
        verificationStatus: 'PENDING',
        showrooms: [],
        branchesCount: 0,
        vehiclesCount: 0,
      };
    }

    const { data: showrooms, error: showroomsError } = await supabase
      .from('showrooms')
      .select('id, name, status')
      .eq('dealer_id', dealer.id);
    if (showroomsError) throw toAppError(showroomsError);

    const showroomIds = (showrooms ?? []).map((showroom) => showroom.id);
    const [branchesCount, vehiclesCount] = await Promise.all([
      countWhereIn('showroom_branches', showroomIds),
      countWhereIn('cars', showroomIds),
    ]);

    return {
      kind: 'dealer',
      dealerId: dealer.id,
      businessName: dealer.business_name,
      verificationStatus: dealer.verification_status,
      showrooms: showrooms ?? [],
      branchesCount,
      vehiclesCount,
    };
  }

  return { kind: 'admin' };
}
