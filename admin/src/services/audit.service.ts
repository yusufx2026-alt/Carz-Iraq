import type { AuditAction, AuditSeverity } from '@/constants/activityActions';
import { AUDIT_ACTIONS, SEVERITY_BY_AUDIT_ACTION } from '@/constants/activityActions';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

type AuditLogEntry =
  import('@/types/database.types').Database['public']['Tables']['audit_logs']['Row'];

export type AuditListActionFilter = AuditAction | 'all';
export type AuditListSeverityFilter = AuditSeverity | 'all';

export interface AuditListParams {
  search: string;
  action: AuditListActionFilter;
  adminId: string | 'all';
  severity: AuditListSeverityFilter;
  dateFrom: string | null;
  dateTo: string | null;
  page: number;
  pageSize: number;
}

export interface AuditListRow {
  entry: AuditLogEntry;
  adminName: string | null;
  severity: AuditSeverity;
}

export interface AuditListResult {
  rows: AuditListRow[];
  totalCount: number;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Security-sensitive subset of audit_logs (Prompt 22 §25-26): admin login/
 * logout, user/dealer suspension, vehicle approval/rejection, showroom
 * approval, report resolution, role change. Immutable by construction --
 * audit_logs has no update/delete policy for any role (docs/DATABASE.md
 * §11), so there is no "cannot edit/delete" check to add here; it is
 * already structurally impossible. No IP metadata is included in search or
 * filters: this schema does not capture request IP anywhere, so there is
 * nothing to surface (Prompt 22 §27's own permission to skip it when it
 * isn't actually stored).
 */
export async function getAuditLogs(params: AuditListParams): Promise<AuditListResult> {
  let query = supabase
    .from('audit_logs')
    .select('*', { count: 'exact' })
    .in('action', AUDIT_ACTIONS);

  if (params.action !== 'all') query = query.eq('action', params.action);
  if (params.adminId !== 'all') query = query.eq('actor_id', params.adminId);
  if (params.severity !== 'all') {
    const actionsAtSeverity = AUDIT_ACTIONS.filter(
      (action) => SEVERITY_BY_AUDIT_ACTION[action] === params.severity,
    );
    query = query.in('action', actionsAtSeverity);
  }
  if (params.dateFrom) query = query.gte('created_at', params.dateFrom);
  if (params.dateTo) query = query.lte('created_at', params.dateTo);

  const term = params.search.trim();
  if (term) {
    if (UUID_RE.test(term)) {
      query = query.or(`entity_id.eq.${term},actor_id.eq.${term}`);
    } else {
      const sanitized = term.replace(/[,()]/g, '');
      const { data: matchingAdmins, error: adminSearchError } = await supabase
        .from('profiles')
        .select('id')
        .in('role', ['ADMIN', 'SUPER_ADMIN'])
        .ilike('full_name', `%${sanitized}%`);
      if (adminSearchError) throw toAppError(adminSearchError);
      const adminIds = (matchingAdmins ?? []).map((admin) => admin.id);
      const actorFilter = adminIds.length > 0 ? `,actor_id.in.(${adminIds.join(',')})` : '';
      query = query.or(`action.ilike.%${sanitized}%${actorFilter}`);
    }
  }

  query = query.order('created_at', { ascending: false });
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data: entries, error, count } = await query;
  if (error) throw toAppError(error);
  if (!entries || entries.length === 0) return { rows: [], totalCount: count ?? 0 };

  const adminIds = [...new Set(entries.map((e) => e.actor_id).filter((id): id is string => !!id))];
  const { data: admins, error: adminsError } =
    adminIds.length > 0
      ? await supabase.from('profiles').select('id, full_name').in('id', adminIds)
      : { data: [], error: null };
  if (adminsError) throw toAppError(adminsError);
  const nameByAdminId = new Map((admins ?? []).map((admin) => [admin.id, admin.full_name]));

  const rows: AuditListRow[] = entries.map((entry) => ({
    entry,
    adminName: entry.actor_id ? (nameByAdminId.get(entry.actor_id) ?? null) : null,
    severity: SEVERITY_BY_AUDIT_ACTION[entry.action as AuditAction] ?? 'NORMAL',
  }));

  return { rows, totalCount: count ?? 0 };
}

export interface AuditableAdmin {
  id: string;
  full_name: string | null;
}

/** Populates the Audit page's "Admin" filter -- every profile that has ever actually acted as the actor on a security-sensitive event, not every admin on the platform (an admin who never did anything auditable shouldn't clutter the filter). */
export async function getAuditableAdmins(): Promise<AuditableAdmin[]> {
  const { data: entries, error } = await supabase
    .from('audit_logs')
    .select('actor_id')
    .in('action', AUDIT_ACTIONS)
    .not('actor_id', 'is', null);
  if (error) throw toAppError(error);

  const actorIds = [
    ...new Set((entries ?? []).map((e) => e.actor_id).filter((id): id is string => !!id)),
  ];
  if (actorIds.length === 0) return [];

  const { data: admins, error: adminsError } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', actorIds)
    .order('full_name');
  if (adminsError) throw toAppError(adminsError);
  return admins ?? [];
}
