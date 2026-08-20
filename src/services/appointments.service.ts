import { supabase } from '@/lib/supabase';
import type { Appointment, AppointmentInsert } from '@/types/appointment';
import type { AppointmentTypeEnum } from '@/types/database.types';
import { toAppError } from '@/utils/errors';

/** The list/detail display shape: an appointment plus the showroom/car names it doesn't itself carry -- same pattern as messages.service.ts's ConversationSummary. */
export interface AppointmentWithDetails extends Appointment {
  showroom_name: string;
  car_title: string | null;
}

async function attachAppointmentDisplay(rows: Appointment[]): Promise<AppointmentWithDetails[]> {
  if (rows.length === 0) return [];
  const showroomIds = [...new Set(rows.map((row) => row.showroom_id))];
  const carIds = [...new Set(rows.map((row) => row.car_id).filter((id): id is string => !!id))];

  const [showroomsResult, carsResult] = await Promise.all([
    supabase.from('showrooms').select('id, name').in('id', showroomIds),
    carIds.length > 0
      ? supabase.from('cars').select('id, title').in('id', carIds)
      : Promise.resolve({ data: [] as { id: string; title: string }[], error: null }),
  ]);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);
  if (carsResult.error) throw toAppError(carsResult.error);

  const showroomNameById = new Map((showroomsResult.data ?? []).map((s) => [s.id, s.name]));
  const carTitleById = new Map((carsResult.data ?? []).map((c) => [c.id, c.title]));

  return rows.map((row) => ({
    ...row,
    showroom_name: showroomNameById.get(row.showroom_id) ?? '',
    car_title: row.car_id ? (carTitleById.get(row.car_id) ?? null) : null,
  }));
}

export async function listCustomerAppointments(
  customerId: string,
): Promise<AppointmentWithDetails[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('customer_id', customerId)
    .order('scheduled_for', { ascending: true });
  if (error) throw toAppError(error);
  return attachAppointmentDisplay(data ?? []);
}

/** The dealer-side display shape: a customer name instead of a showroom name, since the dealer already knows which of their own showrooms this is -- same "resolve what the viewer doesn't already carry" idea as attachAppointmentDisplay(). */
export interface AppointmentWithCustomer extends Appointment {
  customer_name: string;
  car_title: string | null;
}

async function attachDealerAppointmentDisplay(
  rows: Appointment[],
): Promise<AppointmentWithCustomer[]> {
  if (rows.length === 0) return [];
  const customerIds = [...new Set(rows.map((row) => row.customer_id))];
  const carIds = [...new Set(rows.map((row) => row.car_id).filter((id): id is string => !!id))];

  const [customersResult, carsResult] = await Promise.all([
    supabase.from('profiles').select('id, full_name').in('id', customerIds),
    carIds.length > 0
      ? supabase.from('cars').select('id, title').in('id', carIds)
      : Promise.resolve({ data: [] as { id: string; title: string }[], error: null }),
  ]);
  if (customersResult.error) throw toAppError(customersResult.error);
  if (carsResult.error) throw toAppError(carsResult.error);

  const customerNameById = new Map(
    (customersResult.data ?? []).map((customer) => [customer.id, customer.full_name]),
  );
  const carTitleById = new Map((carsResult.data ?? []).map((car) => [car.id, car.title]));

  return rows.map((row) => ({
    ...row,
    customer_name: customerNameById.get(row.customer_id) ?? '',
    car_title: row.car_id ? (carTitleById.get(row.car_id) ?? null) : null,
  }));
}

export async function listShowroomAppointments(
  showroomIds: string[],
): Promise<AppointmentWithCustomer[]> {
  if (showroomIds.length === 0) return [];
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .in('showroom_id', showroomIds)
    .order('scheduled_for', { ascending: true });
  if (error) throw toAppError(error);
  return attachDealerAppointmentDisplay(data ?? []);
}

export async function listUpcomingShowroomAppointments(
  showroomIds: string[],
  limit = 5,
): Promise<AppointmentWithCustomer[]> {
  if (showroomIds.length === 0) return [];
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .in('showroom_id', showroomIds)
    .in('status', ['PENDING', 'CONFIRMED', 'RESCHEDULED'])
    .gte('scheduled_for', new Date().toISOString())
    .order('scheduled_for', { ascending: true })
    .limit(limit);
  if (error) throw toAppError(error);
  return attachDealerAppointmentDisplay(data ?? []);
}

export async function getAppointmentForDealer(
  appointmentId: string,
): Promise<AppointmentWithCustomer> {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('id', appointmentId)
    .single();
  if (error) throw toAppError(error);
  const rows = await attachDealerAppointmentDisplay([data]);
  return rows[0]!; // attachDealerAppointmentDisplay maps 1:1, so a single-row input always yields a single-row output
}

export async function getAppointmentById(appointmentId: string): Promise<AppointmentWithDetails> {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('id', appointmentId)
    .single();
  if (error) throw toAppError(error);
  const rows = await attachAppointmentDisplay([data]);
  return rows[0]!; // attachAppointmentDisplay maps 1:1, so a single-row input always yields a single-row output
}

export async function requestAppointment(appointment: AppointmentInsert) {
  const { data, error } = await supabase
    .from('appointments')
    .insert(appointment)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

/**
 * appointments.max_advance_booking_days bounds how many day-chips the
 * booking flow offers -- platform_settings is world-readable (§4.10 of
 * docs/DATABASE.md), so this is a plain select, not an RPC. Mirrors
 * get_setting_numeric()'s own safe-fallback shape on the client side.
 */
export async function getAppointmentBookingWindowDays(): Promise<number> {
  const { data, error } = await supabase
    .from('platform_settings')
    .select('value')
    .eq('key', 'appointments.max_advance_booking_days')
    .maybeSingle();
  if (error) throw toAppError(error);
  const value = Number(data?.value);
  return Number.isFinite(value) && value > 0 ? value : 60;
}

/** ISO timestamps of bookable slot starts for one branch/date/type -- see get_appointment_availability() in 20260816092500_appointment_availability.sql. */
export async function getAppointmentAvailability(
  branchId: string,
  date: string,
  appointmentType: AppointmentTypeEnum,
): Promise<string[]> {
  const { data, error } = await supabase.rpc('get_appointment_availability', {
    target_branch_id: branchId,
    target_date: date,
    target_type: appointmentType,
  });
  if (error) throw toAppError(error);
  return (data ?? []).map((row) => row.slot_start);
}

/** Cancelling requires a reason -- validate_appointment_status_transition() (20260816091800_appointment_oversight.sql) rejects a CANCELLED write with no cancel-reason column set. */
export async function cancelAppointment(appointmentId: string, reason: string): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'CANCELLED', customer_cancel_reason: reason })
    .eq('id', appointmentId);
  if (error) throw toAppError(error);
}

/**
 * Proposes a new time on an already-CONFIRMED appointment. The transition
 * table only allows CONFIRMED -> RESCHEDULED (never PENDING -> RESCHEDULED,
 * see the migration above), and RESCHEDULED isn't binding until the dealer
 * re-confirms it -- there is no customer-side "confirm" action for that,
 * by design (see StatusBadge's "Awaiting confirmation" label).
 */
export async function requestAppointmentReschedule(
  appointmentId: string,
  newScheduledFor: string,
): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'RESCHEDULED', scheduled_for: newScheduledFor })
    .eq('id', appointmentId);
  if (error) throw toAppError(error);
}

/** A still-PENDING appointment has no dealer confirmation to protect yet, so its time is just edited directly -- no RESCHEDULED transition (PENDING has none, see the same migration). */
export async function updatePendingAppointmentTime(
  appointmentId: string,
  newScheduledFor: string,
): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .update({ scheduled_for: newScheduledFor })
    .eq('id', appointmentId);
  if (error) throw toAppError(error);
}

// ----------------------------------------------------------------------------
// Dealer-side status actions (Prompt 32 Phase E). Every edge here is already
// legal per validate_appointment_status_transition() (PENDING/CONFIRMED/
// RESCHEDULED -> CONFIRMED/DECLINED/CANCELLED/COMPLETED/NO_SHOW) and already
// permitted by appointments_update RLS (any showroom member) -- this is
// pure client wiring, not a new trust boundary. handled_by is stamped on
// every one of these so "who on the dealer side actioned this" is never a
// silently-empty column.
// ----------------------------------------------------------------------------

/** Accepts a still-PENDING request or re-confirms a RESCHEDULED proposal -- both land on the same CONFIRMED write. */
export async function confirmAppointment(appointmentId: string, dealerId: string): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'CONFIRMED', handled_by: dealerId })
    .eq('id', appointmentId);
  if (error) throw toAppError(error);
}

/** Declines a PENDING request or rejects a RESCHEDULED proposal outright -- both land on the same DECLINED write. No dedicated decline-reason column exists, so an optional note goes in dealer_notes (customer-visible, same as any other dealer note). */
export async function declineAppointment(
  appointmentId: string,
  dealerId: string,
  note?: string,
): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'DECLINED', handled_by: dealerId, dealer_notes: note || null })
    .eq('id', appointmentId);
  if (error) throw toAppError(error);
}

export async function dealerCancelAppointment(
  appointmentId: string,
  dealerId: string,
  reason: string,
): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'CANCELLED', dealer_cancel_reason: reason, handled_by: dealerId })
    .eq('id', appointmentId);
  if (error) throw toAppError(error);
}

/** CONFIRMED -> COMPLETED; the trigger doesn't require the scheduled time to already be past (unlike NO_SHOW), so this is available any time an appointment is confirmed. */
export async function completeAppointment(appointmentId: string, dealerId: string): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'COMPLETED', handled_by: dealerId })
    .eq('id', appointmentId);
  if (error) throw toAppError(error);
}

/** CONFIRMED -> NO_SHOW; validate_appointment_status_transition() independently rejects this unless scheduled_for is already in the past, regardless of caller. */
export async function markAppointmentNoShow(
  appointmentId: string,
  dealerId: string,
): Promise<void> {
  const { error } = await supabase
    .from('appointments')
    .update({ status: 'NO_SHOW', handled_by: dealerId })
    .eq('id', appointmentId);
  if (error) throw toAppError(error);
}
