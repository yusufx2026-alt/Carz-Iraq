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

export async function listShowroomAppointments(showroomId: string) {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('showroom_id', showroomId)
    .order('scheduled_for', { ascending: true });
  if (error) throw toAppError(error);
  return data;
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
