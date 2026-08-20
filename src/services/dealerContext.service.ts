import { supabase } from '@/lib/supabase';
import type { UserRoleEnum } from '@/types/database.types';
import { toAppError } from '@/utils/errors';

/**
 * Resolves every showroom a dealer profile is allowed to act for -- the
 * owner's own showrooms, or an active staff member's assigned showroom(s).
 * Shared by any dealer-side feature that needs to scope a query to "my
 * showrooms" (the Car Request Center today; inventory/appointments once
 * their own dealer-facing screens are built).
 */
export async function getMyShowroomIds(profileId: string, role: UserRoleEnum): Promise<string[]> {
  if (role === 'DEALER_OWNER') {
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

  const { data: staffRows, error } = await supabase
    .from('showroom_staff')
    .select('showroom_id')
    .eq('profile_id', profileId)
    .eq('status', 'ACTIVE');
  if (error) throw toAppError(error);
  return (staffRows ?? []).map((row) => row.showroom_id);
}

/**
 * "Can this profile edit the showroom profile/branches/staff, not just view
 * them" -- narrower than getMyShowroomIds()'s own membership check, mirroring
 * manages_showroom() (§6 of docs/DATABASE.md): the owner always can; a
 * DEALER_STAFF only can while their own showroom_staff row is ACTIVE with
 * staff_role='MANAGER'. Client-side only for gating which UI to show -- the
 * showrooms/branches/staff write RLS policies are the real boundary
 * regardless of what this returns.
 */
export async function canManageShowroom(
  profileId: string,
  role: UserRoleEnum,
  showroomId: string,
): Promise<boolean> {
  if (role === 'DEALER_OWNER') return true;

  const { data, error } = await supabase
    .from('showroom_staff')
    .select('staff_role')
    .eq('profile_id', profileId)
    .eq('showroom_id', showroomId)
    .eq('status', 'ACTIVE')
    .maybeSingle();
  if (error) throw toAppError(error);
  return data?.staff_role === 'MANAGER';
}
