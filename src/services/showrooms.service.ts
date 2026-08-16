import { supabase } from '@/lib/supabase';
import { toAppError } from '@/utils/errors';

export async function listApprovedShowrooms() {
  const { data, error } = await supabase
    .from('showrooms')
    .select('*')
    .eq('status', 'APPROVED')
    .order('is_featured', { ascending: false });
  if (error) throw toAppError(error);
  return data;
}

export async function getShowroomById(showroomId: string) {
  const { data, error } = await supabase
    .from('showrooms')
    .select('*')
    .eq('id', showroomId)
    .single();
  if (error) throw toAppError(error);
  return data;
}

export async function listShowroomBranches(showroomId: string) {
  const { data, error } = await supabase
    .from('showroom_branches')
    .select('*')
    .eq('showroom_id', showroomId)
    .eq('is_active', true);
  if (error) throw toAppError(error);
  return data;
}
