import { supabase } from '@/lib/supabase';
import type { UserRoleEnum } from '@/types/database.types';
import { toAppError } from '@/utils/errors';

/**
 * Resolves every showroom a dealer profile is allowed to act for -- the
 * dealer owner's registered showrooms.
 */
export async function getMyShowroomIds(profileId: string, role?: UserRoleEnum | string | null): Promise<string[]> {
  const { data: dealer, error: dealerError } = await supabase
    .from('dealers')
    .select('id')
    .eq('owner_id', profileId)
    .maybeSingle();
  if (dealerError) throw toAppError(dealerError);
  if (!dealer) return [];

  const { data: showrooms, error: showroomsError } = await supabase
    .from('showrooms')
    .select('id')
    .eq('dealer_id', dealer.id);
  if (showroomsError) throw toAppError(showroomsError);
  return (showrooms ?? []).map((showroom) => showroom.id);
}
