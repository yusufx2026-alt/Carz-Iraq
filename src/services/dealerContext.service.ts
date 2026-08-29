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

/**
 * Returns true if the profile can edit the showroom profile, branches, and
 * related settings. Since staff management has been removed, only DEALER
 * owners can manage their showroom. Client-side only for gating which UI
 * to show -- write RLS policies are the real boundary regardless of this.
 */
export async function canManageShowroom(
  profileId: string,
  role: UserRoleEnum,
  showroomId: string,
): Promise<boolean> {
  return role === 'DEALER_OWNER';
}
