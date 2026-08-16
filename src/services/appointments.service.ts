import { supabase } from '@/lib/supabase';
import type { AppointmentInsert } from '@/types/appointment';
import { toAppError } from '@/utils/errors';

export async function listCustomerAppointments(customerId: string) {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .eq('customer_id', customerId)
    .order('scheduled_for', { ascending: true });
  if (error) throw toAppError(error);
  return data;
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

export async function requestAppointment(appointment: AppointmentInsert) {
  const { data, error } = await supabase
    .from('appointments')
    .insert(appointment)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}
