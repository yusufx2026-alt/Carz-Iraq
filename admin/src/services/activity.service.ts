import type { ActivityCategory, ActorType } from '@/constants/activityActions';
import { actorTypeForEntry, categoryForEntry } from '@/constants/activityActions';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

type AuditLogEntry =
  import('@/types/database.types').Database['public']['Tables']['audit_logs']['Row'];

export type ActivityListCategoryFilter = ActivityCategory | 'all';
export type ActivityDateRangeFilter = 'today' | 'yesterday' | 'last7' | 'last30' | 'custom' | 'all';
const ENTITY_TYPES_WITH_A_CATEGORY = [
  'profile',
  'dealer',
  'showroom',
  'car',
  'appointment',
  'report',
  'system_notification',
];

export interface ActivityListParams {
  search: string;
  category: ActivityListCategoryFilter;
  dateRange: ActivityDateRangeFilter;
  dateFrom: string | null;
  dateTo: string | null;
  page: number;
  pageSize: number;
}

export interface ActivityListRow {
  entry: AuditLogEntry;
  category: ActivityCategory;
  actorName: string | null;
  actorType: ActorType;
}

export interface ActivityListResult {
  rows: ActivityListRow[];
  totalCount: number;
}

/** Today/Yesterday/Last 7 Days/Last 30 Days/Custom Range (Prompt 22 §32), resolved against the caller's local clock. */
function dateRangeToBounds(
  range: ActivityDateRangeFilter,
  customFrom: string | null,
  customTo: string | null,
): { from: string | null; to: string | null } {
  const now = new Date();
  const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
  switch (range) {
    case 'today':
      return { from: startOfDay(now).toISOString(), to: null };
    case 'yesterday': {
      const yesterday = startOfDay(now);
      yesterday.setDate(yesterday.getDate() - 1);
      return { from: yesterday.toISOString(), to: startOfDay(now).toISOString() };
    }
    case 'last7': {
      const from = new Date(now);
      from.setDate(from.getDate() - 7);
      return { from: from.toISOString(), to: null };
    }
    case 'last30': {
      const from = new Date(now);
      from.setDate(from.getDate() - 30);
      return { from: from.toISOString(), to: null };
    }
    case 'custom':
      return { from: customFrom, to: customTo };
    default:
      return { from: null, to: null };
  }
}

/**
 * Broad platform activity feed -- everything in audit_logs, the same table
 * the Audit page reads (Prompt 22 §24: "Both may use the same underlying
 * audit architecture"), just without Audit's curated action allow-list.
 * The category filter is a real server-side WHERE (not a post-fetch
 * filter) so pagination/counts stay accurate -- category itself is derived
 * from entity_type/action rather than stored, but the mapping is
 * deterministic enough to express as a query filter.
 */
export async function getActivity(params: ActivityListParams): Promise<ActivityListResult> {
  let query = supabase.from('audit_logs').select('*', { count: 'exact' });

  switch (params.category) {
    case 'USER':
      query = query.eq('entity_type', 'profile').not('action', 'ilike', 'auth.%');
      break;
    case 'AUTHENTICATION':
      query = query.eq('entity_type', 'profile').ilike('action', 'auth.%');
      break;
    case 'DEALER':
      query = query.eq('entity_type', 'dealer');
      break;
    case 'SHOWROOM':
      query = query.eq('entity_type', 'showroom');
      break;
    case 'VEHICLE':
      query = query.eq('entity_type', 'car');
      break;
    case 'APPOINTMENT':
      query = query.eq('entity_type', 'appointment');
      break;
    case 'REPORT':
      query = query.eq('entity_type', 'report');
      break;
    case 'NOTIFICATION':
      query = query.eq('entity_type', 'system_notification');
      break;
    case 'SYSTEM':
      query = query.not('entity_type', 'in', `(${ENTITY_TYPES_WITH_A_CATEGORY.join(',')})`);
      break;
    case 'all':
      break;
  }

  const { from: dateFrom, to: dateTo } = dateRangeToBounds(
    params.dateRange,
    params.dateFrom,
    params.dateTo,
  );
  if (dateFrom) query = query.gte('created_at', dateFrom);
  if (dateTo) query = query.lte('created_at', dateTo);

  const term = params.search.trim();
  if (term) query = query.ilike('action', `%${term.replace(/[,()]/g, '')}%`);

  query = query.order('created_at', { ascending: false });
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data: entries, error, count } = await query;
  if (error) throw toAppError(error);
  if (!entries || entries.length === 0) return { rows: [], totalCount: count ?? 0 };

  const actorIds = [...new Set(entries.map((e) => e.actor_id).filter((id): id is string => !!id))];
  const { data: actors, error: actorsError } =
    actorIds.length > 0
      ? await supabase.from('profiles').select('id, full_name, role').in('id', actorIds)
      : { data: [], error: null };
  if (actorsError) throw toAppError(actorsError);
  const actorById = new Map((actors ?? []).map((actor) => [actor.id, actor]));

  const rows: ActivityListRow[] = entries.map((entry) => {
    const actor = entry.actor_id ? actorById.get(entry.actor_id) : undefined;
    return {
      entry,
      category: categoryForEntry(entry.entity_type, entry.action),
      actorName: actor?.full_name ?? null,
      actorType: actorTypeForEntry(actor?.role ?? null),
    };
  });

  return { rows, totalCount: count ?? 0 };
}

export interface ActivityDashboardEntry {
  entry: AuditLogEntry;
  category: ActivityCategory;
  actorName: string | null;
}

/** The Dashboard's "Recent Activity" widget (Prompt 22 §34) -- last 5, no pagination. */
export async function getRecentActivity(limit = 5): Promise<ActivityDashboardEntry[]> {
  const { data: entries, error } = await supabase
    .from('audit_logs')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw toAppError(error);
  if (!entries || entries.length === 0) return [];

  const actorIds = [...new Set(entries.map((e) => e.actor_id).filter((id): id is string => !!id))];
  const { data: actors, error: actorsError } =
    actorIds.length > 0
      ? await supabase.from('profiles').select('id, full_name').in('id', actorIds)
      : { data: [], error: null };
  if (actorsError) throw toAppError(actorsError);
  const nameByActorId = new Map((actors ?? []).map((actor) => [actor.id, actor.full_name]));

  return entries.map((entry) => ({
    entry,
    category: categoryForEntry(entry.entity_type, entry.action),
    actorName: entry.actor_id ? (nameByActorId.get(entry.actor_id) ?? null) : null,
  }));
}
