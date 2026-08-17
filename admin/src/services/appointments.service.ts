import type { AppointmentStatusEnum, AppointmentTypeEnum } from '@/types/database.types';
import type { Appointment } from '@/types/appointment';
import type { Dealer, Showroom, ShowroomBranch } from '@/types/dealer';
import type { Profile } from '@/types/profile';
import type { Car } from '@/types/vehicle';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

export type AppointmentListStatusFilter = AppointmentStatusEnum | 'all';
export type AppointmentListTypeFilter = AppointmentTypeEnum | 'all';
export type AppointmentListSortKey = 'soonest' | 'latest' | 'newest' | 'oldest';

export interface AppointmentListParams {
  search: string;
  status: AppointmentListStatusFilter;
  type: AppointmentListTypeFilter;
  dateFrom: string | null;
  dateTo: string | null;
  conflictsOnly: boolean;
  sort: AppointmentListSortKey;
  page: number;
  pageSize: number;
}

export interface AppointmentListRow {
  appointment: Appointment;
  customerName: string | null;
  customerEmail: string | null;
  showroomName: string | null;
  dealerName: string | null;
  dealerId: string | null;
  carTitle: string | null;
  hasConflict: boolean;
}

export interface AppointmentListResult {
  rows: AppointmentListRow[];
  totalCount: number;
}

const SORT_MAP: Record<
  AppointmentListSortKey,
  { column: 'scheduled_for' | 'requested_at'; ascending: boolean }
> = {
  soonest: { column: 'scheduled_for', ascending: true },
  latest: { column: 'scheduled_for', ascending: false },
  newest: { column: 'requested_at', ascending: false },
  oldest: { column: 'requested_at', ascending: true },
};

/** A double-booking is only meaningful while both appointments could still happen. */
const ACTIVE_STATUSES: AppointmentStatusEnum[] = ['PENDING', 'CONFIRMED', 'RESCHEDULED'];

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function sanitizeForOrFilter(term: string): string {
  return term.replace(/[,()]/g, '');
}

/**
 * Search covers the appointment's own notes plus the customer's name/email
 * (two-step lookup, same pattern reports.service.ts's getReports() uses for
 * reporter search), plus an exact-ID match when the term looks like a UUID.
 * Deliberately does not also search dealer/showroom names -- the same
 * disproportionate-for-this-phase call every other list in this app makes.
 */
export async function getAppointments(
  params: AppointmentListParams,
): Promise<AppointmentListResult> {
  let query = supabase.from('appointments').select('*', { count: 'exact' });

  if (params.status !== 'all') query = query.eq('status', params.status);
  if (params.type !== 'all') query = query.eq('appointment_type', params.type);
  if (params.dateFrom) query = query.gte('scheduled_for', params.dateFrom);
  if (params.dateTo) query = query.lte('scheduled_for', params.dateTo);

  const term = params.search.trim();
  if (term) {
    if (UUID_RE.test(term)) {
      query = query.eq('id', term);
    } else {
      const sanitized = sanitizeForOrFilter(term);
      const { data: matchingCustomers, error: customerSearchError } = await supabase
        .from('profiles')
        .select('id')
        .or(`full_name.ilike.%${sanitized}%,email.ilike.%${sanitized}%`);
      if (customerSearchError) throw toAppError(customerSearchError);

      const customerIds = (matchingCustomers ?? []).map((profile) => profile.id);
      const customerFilter =
        customerIds.length > 0 ? `,customer_id.in.(${customerIds.join(',')})` : '';
      query = query.or(`notes.ilike.%${sanitized}%${customerFilter}`);
    }
  }

  const sort = SORT_MAP[params.sort];
  query = query.order(sort.column, { ascending: sort.ascending });

  // conflictsOnly is applied after conflict detection below (it depends on
  // a second query), so pagination for that view happens in-memory over the
  // conflicting set rather than in Postgres -- acceptable at this phase's
  // scale, same tradeoff already made for other derived, non-indexed filters.
  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  if (!params.conflictsOnly) query = query.range(from, to);

  const { data: appointments, error, count } = await query;
  if (error) throw toAppError(error);
  if (!appointments || appointments.length === 0) return { rows: [], totalCount: count ?? 0 };

  const conflictIds = await getConflictingAppointmentIds(appointments);

  let pageAppointments = appointments;
  let totalCount = count ?? 0;
  if (params.conflictsOnly) {
    const filtered = appointments.filter((appointment) => conflictIds.has(appointment.id));
    totalCount = filtered.length;
    pageAppointments = filtered.slice(from, to + 1);
  }
  if (pageAppointments.length === 0) return { rows: [], totalCount };

  const customerIds = [...new Set(pageAppointments.map((a) => a.customer_id))];
  const showroomIds = [...new Set(pageAppointments.map((a) => a.showroom_id))];
  const carIds = [
    ...new Set(pageAppointments.map((a) => a.car_id).filter((id): id is string => !!id)),
  ];

  const [customersResult, showroomsResult, carsResult] = await Promise.all([
    supabase.from('profiles').select('id, full_name, email').in('id', customerIds),
    supabase.from('showrooms').select('id, name, dealer_id').in('id', showroomIds),
    carIds.length > 0
      ? supabase.from('cars').select('id, title').in('id', carIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (customersResult.error) throw toAppError(customersResult.error);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);
  if (carsResult.error) throw toAppError(carsResult.error);

  const dealerIds = [...new Set(showroomsResult.data.map((showroom) => showroom.dealer_id))];
  const dealersResult = await supabase
    .from('dealers')
    .select('id, business_name')
    .in('id', dealerIds);
  if (dealersResult.error) throw toAppError(dealersResult.error);

  const customerById = new Map(customersResult.data.map((customer) => [customer.id, customer]));
  const showroomById = new Map(showroomsResult.data.map((showroom) => [showroom.id, showroom]));
  const dealerById = new Map(dealersResult.data.map((dealer) => [dealer.id, dealer]));
  const carById = new Map((carsResult.data ?? []).map((car) => [car.id, car]));

  const rows: AppointmentListRow[] = pageAppointments.map((appointment) => {
    const customer = customerById.get(appointment.customer_id);
    const showroom = showroomById.get(appointment.showroom_id);
    const dealer = showroom ? dealerById.get(showroom.dealer_id) : undefined;
    return {
      appointment,
      customerName: customer?.full_name ?? null,
      customerEmail: customer?.email ?? null,
      showroomName: showroom?.name ?? null,
      dealerName: dealer?.business_name ?? null,
      dealerId: showroom?.dealer_id ?? null,
      carTitle: appointment.car_id ? (carById.get(appointment.car_id)?.title ?? null) : null,
      hasConflict: conflictIds.has(appointment.id),
    };
  });

  return { rows, totalCount };
}

/**
 * Flags a double-booked vehicle: two active (not cancelled/declined/
 * completed/no-show) appointments for the same car at the exact same
 * scheduled_for. Deliberately narrower than a branch/showroom-wide capacity
 * check -- there is no capacity-configuration column anywhere in the schema,
 * and inventing an arbitrary number would be exactly the kind of hardcoded
 * business rule this phase avoids. A specific vehicle promised to two
 * customers at once is the one case that is unambiguous without any config.
 */
async function getConflictingAppointmentIds(appointments: Appointment[]): Promise<Set<string>> {
  const carIds = [
    ...new Set(
      appointments
        .filter((a) => a.car_id && ACTIVE_STATUSES.includes(a.status))
        .map((a) => a.car_id as string),
    ),
  ];
  if (carIds.length === 0) return new Set();

  const { data, error } = await supabase
    .from('appointments')
    .select('id, car_id, scheduled_for, status')
    .in('car_id', carIds)
    .in('status', ACTIVE_STATUSES);
  if (error) throw toAppError(error);

  const idsByCarAndTime = new Map<string, string[]>();
  for (const row of data ?? []) {
    const key = `${row.car_id}:${row.scheduled_for}`;
    const ids = idsByCarAndTime.get(key) ?? [];
    ids.push(row.id);
    idsByCarAndTime.set(key, ids);
  }

  const conflicting = new Set<string>();
  for (const ids of idsByCarAndTime.values()) {
    if (ids.length > 1) for (const id of ids) conflicting.add(id);
  }
  return conflicting;
}

export interface ConflictingAppointment {
  id: string;
  customerName: string | null;
  scheduled_for: string;
  status: AppointmentStatusEnum;
}

/** The detail-page counterpart of getConflictingAppointmentIds -- the other side(s) of one specific appointment's conflict. */
export async function getAppointmentConflicts(
  appointment: Appointment,
): Promise<ConflictingAppointment[]> {
  if (!appointment.car_id || !ACTIVE_STATUSES.includes(appointment.status)) return [];

  const { data, error } = await supabase
    .from('appointments')
    .select('id, customer_id, scheduled_for, status')
    .eq('car_id', appointment.car_id)
    .eq('scheduled_for', appointment.scheduled_for)
    .in('status', ACTIVE_STATUSES)
    .neq('id', appointment.id);
  if (error) throw toAppError(error);
  if (!data || data.length === 0) return [];

  const customerIds = [...new Set(data.map((row) => row.customer_id))];
  const { data: customers, error: customersError } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', customerIds);
  if (customersError) throw toAppError(customersError);
  const nameByCustomerId = new Map((customers ?? []).map((c) => [c.id, c.full_name]));

  return data.map((row) => ({
    id: row.id,
    customerName: nameByCustomerId.get(row.customer_id) ?? null,
    scheduled_for: row.scheduled_for,
    status: row.status,
  }));
}

export interface AppointmentCalendarDay {
  date: string;
  total: number;
  hasConflict: boolean;
}

/**
 * One bounded query per visible month (not per day), grouped client-side --
 * a conflict can only ever land on the same calendar day as the appointment
 * it conflicts with, so this needs no second round-trip the way the list
 * view's cross-page conflict check does.
 */
export async function getAppointmentCalendar(
  monthStartIso: string,
  monthEndIso: string,
): Promise<AppointmentCalendarDay[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('id, scheduled_for, status, car_id')
    .gte('scheduled_for', monthStartIso)
    .lt('scheduled_for', monthEndIso);
  if (error) throw toAppError(error);
  const rows = data ?? [];

  const countByCarAndTime = new Map<string, number>();
  for (const row of rows) {
    if (!row.car_id || !ACTIVE_STATUSES.includes(row.status)) continue;
    const key = `${row.car_id}:${row.scheduled_for}`;
    countByCarAndTime.set(key, (countByCarAndTime.get(key) ?? 0) + 1);
  }

  const byDay = new Map<string, { total: number; hasConflict: boolean }>();
  for (const row of rows) {
    const day = row.scheduled_for.slice(0, 10);
    const entry = byDay.get(day) ?? { total: 0, hasConflict: false };
    entry.total += 1;
    if (row.car_id && ACTIVE_STATUSES.includes(row.status)) {
      const key = `${row.car_id}:${row.scheduled_for}`;
      if ((countByCarAndTime.get(key) ?? 0) > 1) entry.hasConflict = true;
    }
    byDay.set(day, entry);
  }

  return [...byDay.entries()]
    .map(([date, value]) => ({ date, ...value }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** Shared with dashboard.service.ts so the platform-wide conflict count has one source of truth. */
export async function getAppointmentConflictCount(): Promise<number> {
  const { data: activeRows, error: activeError } = await supabase
    .from('appointments')
    .select('id, car_id, scheduled_for')
    .not('car_id', 'is', null)
    .in('status', ACTIVE_STATUSES);
  if (activeError) throw toAppError(activeError);

  const countByCarAndTime = new Map<string, number>();
  for (const row of activeRows ?? []) {
    const key = `${row.car_id}:${row.scheduled_for}`;
    countByCarAndTime.set(key, (countByCarAndTime.get(key) ?? 0) + 1);
  }
  let conflicts = 0;
  for (const rowCount of countByCarAndTime.values()) if (rowCount > 1) conflicts += rowCount;
  return conflicts;
}

export interface AppointmentStatistics {
  total: number;
  pending: number;
  confirmed: number;
  rescheduled: number;
  completed: number;
  cancelled: number;
  declined: number;
  noShow: number;
  conflicts: number;
}

export async function getAppointmentStatistics(): Promise<AppointmentStatistics> {
  const headCount = () => supabase.from('appointments').select('*', { count: 'exact', head: true });

  const [total, pending, confirmed, rescheduled, completed, cancelled, declined, noShow] =
    await Promise.all([
      headCount(),
      headCount().eq('status', 'PENDING'),
      headCount().eq('status', 'CONFIRMED'),
      headCount().eq('status', 'RESCHEDULED'),
      headCount().eq('status', 'COMPLETED'),
      headCount().eq('status', 'CANCELLED'),
      headCount().eq('status', 'DECLINED'),
      headCount().eq('status', 'NO_SHOW'),
    ]);

  for (const result of [
    total,
    pending,
    confirmed,
    rescheduled,
    completed,
    cancelled,
    declined,
    noShow,
  ]) {
    if (result.error) throw toAppError(result.error);
  }

  const conflicts = await getAppointmentConflictCount();

  return {
    total: total.count ?? 0,
    pending: pending.count ?? 0,
    confirmed: confirmed.count ?? 0,
    rescheduled: rescheduled.count ?? 0,
    completed: completed.count ?? 0,
    cancelled: cancelled.count ?? 0,
    declined: declined.count ?? 0,
    noShow: noShow.count ?? 0,
    conflicts,
  };
}

export interface AppointmentDetail {
  appointment: Appointment;
  customer: Profile | null;
  showroom: Showroom | null;
  dealer: Dealer | null;
  branch: ShowroomBranch | null;
  car: Car | null;
  handledBy: Profile | null;
  cancelledBy: Profile | null;
}

export async function getAppointment(appointmentId: string): Promise<AppointmentDetail> {
  const { data: appointment, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('id', appointmentId)
    .single();
  if (error) throw toAppError(error);

  const [customerResult, showroomResult] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', appointment.customer_id).maybeSingle(),
    supabase.from('showrooms').select('*').eq('id', appointment.showroom_id).maybeSingle(),
  ]);
  if (customerResult.error) throw toAppError(customerResult.error);
  if (showroomResult.error) throw toAppError(showroomResult.error);

  let dealer: Dealer | null = null;
  if (showroomResult.data) {
    const { data, error: dealerError } = await supabase
      .from('dealers')
      .select('*')
      .eq('id', showroomResult.data.dealer_id)
      .maybeSingle();
    if (dealerError) throw toAppError(dealerError);
    dealer = data;
  }

  let branch: ShowroomBranch | null = null;
  if (appointment.branch_id) {
    const { data, error: branchError } = await supabase
      .from('showroom_branches')
      .select('*')
      .eq('id', appointment.branch_id)
      .maybeSingle();
    if (branchError) throw toAppError(branchError);
    branch = data;
  }

  let car: Car | null = null;
  if (appointment.car_id) {
    const { data, error: carError } = await supabase
      .from('cars')
      .select('*')
      .eq('id', appointment.car_id)
      .maybeSingle();
    if (carError) throw toAppError(carError);
    car = data;
  }

  let handledBy: Profile | null = null;
  if (appointment.handled_by) {
    const { data, error: handledByError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', appointment.handled_by)
      .maybeSingle();
    if (handledByError) throw toAppError(handledByError);
    handledBy = data;
  }

  let cancelledBy: Profile | null = null;
  if (appointment.cancelled_by) {
    const { data, error: cancelledByError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', appointment.cancelled_by)
      .maybeSingle();
    if (cancelledByError) throw toAppError(cancelledByError);
    cancelledBy = data;
  }

  return {
    appointment,
    customer: customerResult.data,
    showroom: showroomResult.data,
    dealer,
    branch,
    car,
    handledBy,
    cancelledBy,
  };
}

export interface AppointmentActivityEntry {
  id: string;
  action: string;
  entity_type: string;
  metadata: unknown;
  created_at: string;
}

/** Doubles as the reschedule/status history (audit_appointment_change() logs both status_changed and rescheduled rows generically), so this needs no separate history table. */
export async function getAppointmentActivity(
  appointmentId: string,
): Promise<AppointmentActivityEntry[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, action, entity_type, metadata, created_at')
    .eq('entity_id', appointmentId)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw toAppError(error);
  return data ?? [];
}

// ----------------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------------
// Every one of these is a plain appointments UPDATE through the existing RLS
// (appointments_update) + validate_appointment_status_transition() trigger --
// the trigger is the single source of truth for which edges exist and which
// business rules apply (cancellation reason required, NO_SHOW timing, ...),
// so there is nothing left for the client to enforce.

async function setAppointmentStatus(
  appointmentId: string,
  status: AppointmentStatusEnum,
  extra?: { scheduled_for?: string; admin_cancel_reason?: string },
): Promise<Appointment> {
  const update: {
    status: AppointmentStatusEnum;
    scheduled_for?: string;
    admin_cancel_reason?: string;
  } = { status, ...extra };

  const { data, error } = await supabase
    .from('appointments')
    .update(update)
    .eq('id', appointmentId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

/** Admin stepping in on a stuck PENDING request the showroom hasn't actioned. */
export const confirmAppointmentAsAdmin = (appointmentId: string) =>
  setAppointmentStatus(appointmentId, 'CONFIRMED');
export const declineAppointmentAsAdmin = (appointmentId: string) =>
  setAppointmentStatus(appointmentId, 'DECLINED');
export const completeAppointmentAsAdmin = (appointmentId: string) =>
  setAppointmentStatus(appointmentId, 'COMPLETED');
/** The trigger enforces this can only land on a CONFIRMED appointment whose time has passed -- see validate_appointment_status_transition(). */
export const markAppointmentNoShow = (appointmentId: string) =>
  setAppointmentStatus(appointmentId, 'NO_SHOW');
export const cancelAppointmentAsAdmin = (appointmentId: string, reason: string) =>
  setAppointmentStatus(appointmentId, 'CANCELLED', { admin_cancel_reason: reason });
/** Platform-initiated reschedule (e.g. resolving a double-booking) -- original_scheduled_for stays untouched. */
export const rescheduleAppointmentAsAdmin = (appointmentId: string, scheduledFor: string) =>
  setAppointmentStatus(appointmentId, 'RESCHEDULED', { scheduled_for: scheduledFor });
