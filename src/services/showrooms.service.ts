import type { DealerVerificationStatus } from '@/constants/statuses';
import { supabase } from '@/lib/supabase';
import type { Showroom } from '@/types/showroom';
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

export interface ShowroomDetail extends Showroom {
  dealerVerificationStatus: DealerVerificationStatus;
}

export async function getShowroomById(showroomId: string): Promise<ShowroomDetail> {
  const { data: showroom, error: showroomError } = await supabase
    .from('showrooms')
    .select('*')
    .eq('id', showroomId)
    .single();
  if (showroomError) throw toAppError(showroomError);

  const { data: dealer, error: dealerError } = await supabase
    .from('dealers')
    .select('verification_status')
    .eq('id', showroom.dealer_id)
    .single();
  if (dealerError) throw toAppError(dealerError);

  return { ...showroom, dealerVerificationStatus: dealer.verification_status };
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

/** Distinct showroom ids with an active branch in the given governorate -- the shared "which showrooms are local" building block Home's Nearby/Recommended sections and Explore's location filter both need. */
export async function listShowroomIdsByGovernorate(governorate: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('showroom_branches')
    .select('showroom_id')
    .eq('governorate', governorate)
    .eq('is_active', true);
  if (error) throw toAppError(error);
  return [...new Set((data ?? []).map((row) => row.showroom_id))];
}
