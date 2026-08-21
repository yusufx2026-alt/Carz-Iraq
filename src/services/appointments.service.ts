import { supabase } from '@/lib/supabase';
import type { Appointment, AppointmentInsert, AppointmentUpdate } from '@/types/appointment';
import type { AppointmentStatusEnum } from '@/types/database.types';
import { toAppError } from '@/utils/errors';

export interface AppointmentWithRelations extends Appointment {
  customer?: {
    id: string;
    full_name: string | null;
    phone: string | null;
    avatar_url: string | null;
  } | null;
  showroom?: {
    id: string;
    name: string;
    phone: string | null;
    logo_url: string | null;
  } | null;
  car?: {
    id: string;
    title: string;
    price_amount: number;
    price_currency: string;
    year: number;
  } | null;
  branch?: {
    id: string;
    name: string;
    address_line: string;
    governorate: string;
  } | null;
}

export async function listCustomerAppointments(customerId: string): Promise<AppointmentWithRelations[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select(`
      *,
      showroom:showrooms(id, name, phone, logo_url),
      car:cars(id, title, price_amount, price_currency, year),
      branch:showroom_branches(id, name, address_line, governorate)
    `)
    .eq('customer_id', customerId)
    .order('scheduled_for', { ascending: true });

  if (error) throw toAppError(error);
  return (data as any) ?? [];
}

export async function listShowroomAppointments(showroomId: string): Promise<AppointmentWithRelations[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select(`
      *,
      customer:profiles!customer_id(id, full_name, phone, avatar_url),
      car:cars(id, title, price_amount, price_currency, year),
      branch:showroom_branches(id, name, address_line, governorate)
    `)
    .eq('showroom_id', showroomId)
    .order('scheduled_for', { ascending: true });

  if (error) throw toAppError(error);
  return (data as any) ?? [];
}

export async function requestAppointment(appointment: AppointmentInsert): Promise<Appointment> {
  const { data, error } = await supabase
    .from('appointments')
    .insert(appointment)
    .select('*')
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function updateAppointmentStatus(
  appointmentId: string,
  updates: AppointmentUpdate,
): Promise<Appointment> {
  const { data, error } = await supabase
    .from('appointments')
    .update(updates)
    .eq('id', appointmentId)
    .select('*')
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function confirmAppointment(appointmentId: string): Promise<Appointment> {
  return updateAppointmentStatus(appointmentId, {
    status: 'CONFIRMED',
    confirmed_at: new Date().toISOString(),
  });
}

export async function rejectAppointment(
  appointmentId: string,
  dealerCancelReason?: string,
): Promise<Appointment> {
  return updateAppointmentStatus(appointmentId, {
    status: 'DECLINED',
    cancelled_at: new Date().toISOString(),
    cancelled_by: 'DEALER',
    dealer_cancel_reason: dealerCancelReason ?? 'Unavailable at requested time',
  });
}

export async function rescheduleAppointment(
  appointmentId: string,
  newDateTime: string,
  notes?: string,
): Promise<Appointment> {
  return updateAppointmentStatus(appointmentId, {
    scheduled_for: newDateTime,
    status: 'RESCHEDULED',
    dealer_notes: notes,
  });
}

export async function completeAppointment(appointmentId: string): Promise<Appointment> {
  return updateAppointmentStatus(appointmentId, {
    status: 'COMPLETED',
  });
}

export async function cancelAppointment(
  appointmentId: string,
  cancelledBy: 'CUSTOMER' | 'DEALER',
  reason?: string,
): Promise<Appointment> {
  return updateAppointmentStatus(appointmentId, {
    status: 'CANCELLED',
    cancelled_at: new Date().toISOString(),
    cancelled_by: cancelledBy,
    customer_cancel_reason: cancelledBy === 'CUSTOMER' ? reason : null,
    dealer_cancel_reason: cancelledBy === 'DEALER' ? reason : null,
  });
}
