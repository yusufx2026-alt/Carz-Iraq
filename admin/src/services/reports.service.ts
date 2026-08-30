import type {
  ReportPriorityEnum,
  ReportReasonEnum,
  ReportStatusEnum,
  ReportTargetTypeEnum,
} from '@/types/database.types';
import type { Dealer, Showroom } from '@/types/dealer';
import type { Profile } from '@/types/profile';
import type { Car } from '@/types/vehicle';
import { toAppError } from '@/utils/errors';

import { getPublicUrl } from '@/lib/storage';
import { supabase } from '@/lib/supabase';

export type ReportListStatusFilter = ReportStatusEnum | 'all';
export type ReportListPriorityFilter = ReportPriorityEnum | 'all';
export type ReportListTargetTypeFilter = ReportTargetTypeEnum | 'all';
export type ReportListReasonFilter = ReportReasonEnum | 'all';
/** 'unassigned' powers the dashboard's "Unassigned Reports" widget link (§21); a UUID targets one specific admin. */
export type ReportListAssignedFilter = 'all' | 'unassigned' | string;
/** 'queue' is the default triage ordering (§43): priority DESC, then oldest first -- report_priority's enum declaration order (LOW < NORMAL < HIGH < CRITICAL) makes a plain ORDER BY priority DESC sort CRITICAL-first for free. */
export type ReportListSortKey = 'queue' | 'newest' | 'oldest';

export interface ReportListParams {
  search: string;
  status: ReportListStatusFilter;
  priority: ReportListPriorityFilter;
  targetType: ReportListTargetTypeFilter;
  reason: ReportListReasonFilter;
  assigned: ReportListAssignedFilter;
  dateFrom: string | null;
  dateTo: string | null;
  sort: ReportListSortKey;
  page: number;
  pageSize: number;
}

export interface ReportListRow {
  report: Report;
  reporterName: string | null;
  /** Resolved display name for VEHICLE/DEALER/SHOWROOM/USER targets only -- the other target types would need a multi-table join per row just for a list label, disproportionate for this phase (see getReportedEntityPreview for the full resolution used on the detail page). */
  targetLabel: string | null;
  assignedToName: string | null;
}

export interface ReportListResult {
  rows: ReportListRow[];
  totalCount: number;
}

type Report = import('@/types/database.types').Database['public']['Tables']['reports']['Row'];
type ReportNote =
  import('@/types/database.types').Database['public']['Tables']['report_notes']['Row'];
type Appointment =
  import('@/types/database.types').Database['public']['Tables']['appointments']['Row'];
type Review = import('@/types/database.types').Database['public']['Tables']['reviews']['Row'];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizeForOrFilter(term: string): string {
  return term.replace(/[,()]/g, '');
}

/**
 * Search covers the report's own `details` text and reporter name/email/
 * phone (two-step lookup, same pattern getDealers() uses for owner search),
 * plus an exact-ID match when the term looks like a UUID. Deliberately does
 * not also search into the reported entity's own name (vehicle title,
 * dealer name, ...) -- the same disproportionate-for-this-phase call
 * dealers.service.ts and vehicles.service.ts already made for their own
 * cross-table search fields.
 */
export async function getReports(params: ReportListParams): Promise<ReportListResult> {
  let query = supabase.from('reports').select('*', { count: 'exact' });

  if (params.status !== 'all') query = query.eq('status', params.status);
  if (params.priority !== 'all') query = query.eq('priority', params.priority);
  if (params.targetType !== 'all') query = query.eq('target_type', params.targetType);
  if (params.reason !== 'all') query = query.eq('reason', params.reason);
  if (params.assigned === 'unassigned') query = query.is('assigned_to', null);
  else if (params.assigned !== 'all') query = query.eq('assigned_to', params.assigned);
  if (params.dateFrom) query = query.gte('created_at', params.dateFrom);
  if (params.dateTo) query = query.lte('created_at', params.dateTo);

  const term = params.search.trim();
  if (term) {
    if (UUID_RE.test(term)) {
      query = query.eq('id', term);
    } else {
      const sanitized = sanitizeForOrFilter(term);
      const { data: matchingReporters, error: reporterSearchError } = await supabase
        .from('profiles')
        .select('id')
        .or(`full_name.ilike.%${sanitized}%,email.ilike.%${sanitized}%`);
      if (reporterSearchError) throw toAppError(reporterSearchError);

      const reporterIds = (matchingReporters ?? []).map((profile) => profile.id);
      const reporterFilter =
        reporterIds.length > 0 ? `,reporter_id.in.(${reporterIds.join(',')})` : '';
      query = query.or(`details.ilike.%${sanitized}%${reporterFilter}`);
    }
  }

  if (params.sort === 'queue') {
    query = query.order('priority', { ascending: false }).order('created_at', { ascending: true });
  } else {
    query = query.order('created_at', { ascending: params.sort === 'oldest' });
  }

  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data: reports, error, count } = await query;
  if (error) throw toAppError(error);
  if (!reports || reports.length === 0) return { rows: [], totalCount: count ?? 0 };

  const reporterIds = [...new Set(reports.map((report) => report.reporter_id))];
  const assignedIds = [
    ...new Set(reports.map((report) => report.assigned_to).filter((id): id is string => !!id)),
  ];
  const profileIds = [...new Set([...reporterIds, ...assignedIds])];

  const profilesResult = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', profileIds);
  if (profilesResult.error) throw toAppError(profilesResult.error);
  const nameByProfileId = new Map(
    profilesResult.data.map((profile) => [profile.id, profile.full_name]),
  );

  const targetLabelByKey = await resolveTargetLabels(reports);

  const rows: ReportListRow[] = reports.map((report) => ({
    report,
    reporterName: nameByProfileId.get(report.reporter_id) ?? null,
    targetLabel: targetLabelByKey.get(`${report.target_type}:${report.target_id}`) ?? null,
    assignedToName: report.assigned_to ? (nameByProfileId.get(report.assigned_to) ?? null) : null,
  }));

  return { rows, totalCount: count ?? 0 };
}

/** Batched per target_type so a page of 25 mixed-target reports costs a handful of queries, not one per row. */
async function resolveTargetLabels(reports: Report[]): Promise<Map<string, string>> {
  const labels = new Map<string, string>();

  const carIds = reports.filter((r) => r.target_type === 'VEHICLE').map((r) => r.target_id);
  const dealerIds = reports.filter((r) => r.target_type === 'DEALER').map((r) => r.target_id);
  const showroomIds = reports.filter((r) => r.target_type === 'SHOWROOM').map((r) => r.target_id);
  const userIds = reports.filter((r) => r.target_type === 'USER').map((r) => r.target_id);

  const [carsResult, dealersResult, showroomsResult, usersResult] = await Promise.all([
    carIds.length > 0
      ? supabase.from('cars').select('id, title').in('id', carIds)
      : Promise.resolve({ data: [], error: null }),
    dealerIds.length > 0
      ? supabase.from('dealers').select('id, business_name').in('id', dealerIds)
      : Promise.resolve({ data: [], error: null }),
    showroomIds.length > 0
      ? supabase.from('showrooms').select('id, name').in('id', showroomIds)
      : Promise.resolve({ data: [], error: null }),
    userIds.length > 0
      ? supabase.from('profiles').select('id, full_name').in('id', userIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (carsResult.error) throw toAppError(carsResult.error);
  if (dealersResult.error) throw toAppError(dealersResult.error);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);
  if (usersResult.error) throw toAppError(usersResult.error);

  for (const car of carsResult.data ?? []) labels.set(`VEHICLE:${car.id}`, car.title);
  for (const dealer of dealersResult.data ?? [])
    labels.set(`DEALER:${dealer.id}`, dealer.business_name);
  for (const showroom of showroomsResult.data ?? [])
    labels.set(`SHOWROOM:${showroom.id}`, showroom.name);
  for (const user of usersResult.data ?? [])
    labels.set(`USER:${user.id}`, user.full_name ?? user.id);

  return labels;
}

export interface ReportStatistics {
  total: number;
  open: number;
  underReview: number;
  investigating: number;
  escalated: number;
  resolved: number;
  rejected: number;
  highPriority: number;
  critical: number;
  unassigned: number;
}

export async function getReportStatistics(): Promise<ReportStatistics> {
  const headCount = () => supabase.from('reports').select('*', { count: 'exact', head: true });

  const [
    total,
    open,
    underReview,
    investigating,
    escalated,
    resolved,
    rejected,
    highPriority,
    critical,
    unassigned,
  ] = await Promise.all([
    headCount(),
    headCount().eq('status', 'OPEN'),
    headCount().eq('status', 'UNDER_REVIEW'),
    headCount().eq('status', 'INVESTIGATING'),
    headCount().eq('status', 'ESCALATED'),
    headCount().eq('status', 'RESOLVED'),
    headCount().eq('status', 'REJECTED'),
    headCount().eq('priority', 'HIGH'),
    headCount().eq('priority', 'CRITICAL'),
    headCount().is('assigned_to', null),
  ]);

  for (const result of [
    total,
    open,
    underReview,
    investigating,
    escalated,
    resolved,
    rejected,
    highPriority,
    critical,
    unassigned,
  ]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    total: total.count ?? 0,
    open: open.count ?? 0,
    underReview: underReview.count ?? 0,
    investigating: investigating.count ?? 0,
    escalated: escalated.count ?? 0,
    resolved: resolved.count ?? 0,
    rejected: rejected.count ?? 0,
    highPriority: highPriority.count ?? 0,
    critical: critical.count ?? 0,
    unassigned: unassigned.count ?? 0,
  };
}

export interface ReportDetail {
  report: Report;
  reporter: Profile | null;
  assignedAdmin: Profile | null;
}

export async function getReport(reportId: string): Promise<ReportDetail> {
  const { data: report, error } = await supabase
    .from('reports')
    .select('*')
    .eq('id', reportId)
    .single();
  if (error) throw toAppError(error);

  const { data: reporter, error: reporterError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', report.reporter_id)
    .maybeSingle();
  if (reporterError) throw toAppError(reporterError);

  let assignedAdmin: Profile | null = null;
  if (report.assigned_to) {
    const { data, error: assignedError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', report.assigned_to)
      .maybeSingle();
    if (assignedError) throw toAppError(assignedError);
    assignedAdmin = data;
  }

  return { report, reporter, assignedAdmin };
}

export interface ReportConversationMessage {
  id: string;
  sender_id: string;
  sender_name: string | null;
  message_type: string;
  body: string | null;
  attachment_url: string | null;
  deleted_at: string | null;
  created_at: string;
}

export interface ReportConversation {
  conversation_id: string;
  flagged_message_id: string;
  messages: ReportConversationMessage[];
}

export type ReportedEntityPreview =
  | {
      kind: 'VEHICLE';
      car: Car;
      brandName: string | null;
      modelName: string | null;
      dealerName: string | null;
      dealerId: string | null;
      showroomName: string | null;
      coverImageUrl: string | null;
    }
  | { kind: 'DEALER'; dealer: Dealer; ownerName: string | null }
  | { kind: 'SHOWROOM'; showroom: Showroom; dealerName: string | null; dealerId: string | null }
  | { kind: 'USER'; profile: Profile }
  | { kind: 'MESSAGE'; conversation: ReportConversation }
  | {
      kind: 'APPOINTMENT';
      appointment: Appointment;
      customerName: string | null;
      showroomName: string | null;
    }
  | { kind: 'REVIEW'; review: Review; authorName: string | null; showroomName: string | null }
  | { kind: 'OTHER' }
  | { kind: 'NOT_FOUND' };

/**
 * Resolves whatever a report's (target_type, target_id) points at, linking
 * back into the existing Vehicle/Dealer/User management screens rather than
 * duplicating them (§18) -- Message/Appointment/Review have no dedicated
 * admin screens to link to yet, so their preview is rendered inline instead.
 */
export async function getReportedEntityPreview(
  targetType: ReportTargetTypeEnum,
  targetId: string,
  reportId: string,
): Promise<ReportedEntityPreview> {
  switch (targetType) {
    case 'VEHICLE': {
      const { data: car, error } = await supabase
        .from('cars')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      if (error) throw toAppError(error);
      if (!car) return { kind: 'NOT_FOUND' };

      const [showroomResult, brandResult, modelResult, coverResult] = await Promise.all([
        supabase
          .from('showrooms')
          .select('id, name, dealer_id')
          .eq('id', car.showroom_id)
          .maybeSingle(),
        supabase.from('brands').select('name').eq('id', car.brand_id).maybeSingle(),
        supabase.from('models').select('name').eq('id', car.model_id).maybeSingle(),
        supabase
          .from('car_images')
          .select('storage_path')
          .eq('car_id', car.id)
          .eq('is_cover', true)
          .maybeSingle(),
      ]);
      if (showroomResult.error) throw toAppError(showroomResult.error);
      if (brandResult.error) throw toAppError(brandResult.error);
      if (modelResult.error) throw toAppError(modelResult.error);
      if (coverResult.error) throw toAppError(coverResult.error);

      let dealerName: string | null = null;
      if (showroomResult.data) {
        const { data, error: dealerError } = await supabase
          .from('dealers')
          .select('business_name')
          .eq('id', showroomResult.data.dealer_id)
          .maybeSingle();
        if (dealerError) throw toAppError(dealerError);
        dealerName = data?.business_name ?? null;
      }

      return {
        kind: 'VEHICLE',
        car,
        brandName: brandResult.data?.name ?? null,
        modelName: modelResult.data?.name ?? null,
        showroomName: showroomResult.data?.name ?? null,
        dealerName,
        dealerId: showroomResult.data?.dealer_id ?? null,
        coverImageUrl: coverResult.data
          ? getPublicUrl('car-images', coverResult.data.storage_path)
          : null,
      };
    }
    case 'DEALER': {
      const { data: dealer, error } = await supabase
        .from('dealers')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      if (error) throw toAppError(error);
      if (!dealer) return { kind: 'NOT_FOUND' };
      const { data: owner, error: ownerError } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', dealer.owner_id)
        .maybeSingle();
      if (ownerError) throw toAppError(ownerError);
      return { kind: 'DEALER', dealer, ownerName: owner?.full_name ?? null };
    }
    case 'SHOWROOM': {
      const { data: showroom, error } = await supabase
        .from('showrooms')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      if (error) throw toAppError(error);
      if (!showroom) return { kind: 'NOT_FOUND' };
      const { data: dealer, error: dealerError } = await supabase
        .from('dealers')
        .select('business_name')
        .eq('id', showroom.dealer_id)
        .maybeSingle();
      if (dealerError) throw toAppError(dealerError);
      return {
        kind: 'SHOWROOM',
        showroom,
        dealerName: dealer?.business_name ?? null,
        dealerId: showroom.dealer_id,
      };
    }
    case 'USER': {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      if (error) throw toAppError(error);
      return profile ? { kind: 'USER', profile } : { kind: 'NOT_FOUND' };
    }
    case 'MESSAGE': {
      // Routed through get_conversation_for_report() rather than a direct
      // `messages` query -- this is the one path to message content, and it
      // unconditionally writes its own audit row (see the migration), so
      // there is no separate/skippable client-side audit call to remember.
      const { data, error } = await supabase.rpc('get_conversation_for_report', {
        p_report_id: reportId,
      });
      if (error) throw toAppError(error);
      if (!data) return { kind: 'NOT_FOUND' };
      // Json's object variant has no required keys, so it doesn't structurally
      // overlap with ReportConversation -- same unknown-bridge cast settings.service.ts
      // uses for the reverse direction.
      return { kind: 'MESSAGE', conversation: data as unknown as ReportConversation };
    }
    case 'APPOINTMENT': {
      const { data: appointment, error } = await supabase
        .from('appointments')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      if (error) throw toAppError(error);
      if (!appointment) return { kind: 'NOT_FOUND' };
      const [customerResult, showroomResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('full_name')
          .eq('id', appointment.customer_id)
          .maybeSingle(),
        supabase.from('showrooms').select('name').eq('id', appointment.showroom_id).maybeSingle(),
      ]);
      if (customerResult.error) throw toAppError(customerResult.error);
      if (showroomResult.error) throw toAppError(showroomResult.error);
      return {
        kind: 'APPOINTMENT',
        appointment,
        customerName: customerResult.data?.full_name ?? null,
        showroomName: showroomResult.data?.name ?? null,
      };
    }
    case 'REVIEW': {
      const { data: review, error } = await supabase
        .from('reviews')
        .select('*')
        .eq('id', targetId)
        .maybeSingle();
      if (error) throw toAppError(error);
      if (!review) return { kind: 'NOT_FOUND' };
      const [authorResult, showroomResult] = await Promise.all([
        supabase.from('profiles').select('full_name').eq('id', review.customer_id).maybeSingle(),
        supabase.from('showrooms').select('name').eq('id', review.showroom_id).maybeSingle(),
      ]);
      if (authorResult.error) throw toAppError(authorResult.error);
      if (showroomResult.error) throw toAppError(showroomResult.error);
      return {
        kind: 'REVIEW',
        review,
        authorName: authorResult.data?.full_name ?? null,
        showroomName: showroomResult.data?.name ?? null,
      };
    }
    case 'OTHER':
    default:
      return { kind: 'OTHER' };
  }
}

export async function getReportNotes(reportId: string): Promise<ReportNote[]> {
  const { data, error } = await supabase
    .from('report_notes')
    .select('*')
    .eq('report_id', reportId)
    .order('created_at', { ascending: false });
  if (error) throw toAppError(error);
  return data ?? [];
}

export interface ReportActivityEntry {
  id: string;
  action: string;
  entity_type: string;
  metadata: unknown;
  created_at: string;
}

export async function getReportActivity(reportId: string): Promise<ReportActivityEntry[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, action, entity_type, metadata, created_at')
    .eq('entity_id', reportId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw toAppError(error);
  return data ?? [];
}

export interface AssignableAdmin {
  id: string;
  full_name: string | null;
  email: string | null;
}

export async function getAssignableAdmins(): Promise<AssignableAdmin[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, full_name, email')
    .in('role', ['ADMIN', 'SUPER_ADMIN'])
    .order('full_name');
  if (error) throw toAppError(error);
  return data ?? [];
}

// ----------------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------------
// Every one of these is a plain reports/report_notes UPDATE or INSERT through
// the existing RLS (reports_update_admin_only, report_notes_*_admin_only) +
// validate_report_status_transition() trigger -- there is no separate
// "admin API," same principle as every other module in this app.

export async function assignReport(reportId: string, adminId: string | null): Promise<Report> {
  const { data, error } = await supabase
    .from('reports')
    .update({ assigned_to: adminId })
    .eq('id', reportId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

async function setReportStatus(
  reportId: string,
  status: ReportStatusEnum,
  resolutionNotes?: string,
  priority?: ReportPriorityEnum,
): Promise<Report> {
  const update: {
    status: ReportStatusEnum;
    resolution_notes?: string;
    priority?: ReportPriorityEnum;
  } = { status };
  if (resolutionNotes) update.resolution_notes = resolutionNotes;
  if (priority) update.priority = priority;

  const { data, error } = await supabase
    .from('reports')
    .update(update)
    .eq('id', reportId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export const startReportReview = (reportId: string) => setReportStatus(reportId, 'UNDER_REVIEW');
export const startReportInvestigation = (reportId: string) =>
  setReportStatus(reportId, 'INVESTIGATING');
export const resolveReport = (reportId: string, notes: string) =>
  setReportStatus(reportId, 'RESOLVED', notes);
export const rejectReport = (reportId: string, notes: string) =>
  setReportStatus(reportId, 'REJECTED', notes);
// priority is sent explicitly (the trigger forces it to CRITICAL regardless)
// so the AFTER UPDATE OF priority audit trigger actually fires -- Postgres
// decides whether a column-scoped trigger fires from the UPDATE statement's
// own SET list, not from what a BEFORE trigger changes internally.
export const escalateReport = (reportId: string, notes: string) =>
  setReportStatus(reportId, 'ESCALATED', notes, 'CRITICAL');
export const reopenReport = (reportId: string) => setReportStatus(reportId, 'REOPENED');

export async function addReportNote(reportId: string, note: string): Promise<ReportNote> {
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('report_notes')
    .insert({ report_id: reportId, author_id: auth.user?.id ?? '', note })
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}
