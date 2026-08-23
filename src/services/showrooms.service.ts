import type { IraqGovernorate } from '@/constants/app';
import type { DealerVerificationStatus } from '@/constants/statuses';
import { buildStoragePath, resolveImageContentType, uploadImageAsset } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import type { Json } from '@/types/database.types';
import type {
  Showroom,
  ShowroomBranch,
  ShowroomBranchUpdate,
  ShowroomUpdate,
  WorkingHours,
} from '@/types/showroom';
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

/** The dealer-side ShowroomSwitcher's own display data -- only ever queried for a caller's own showroom_member-visible rows (RLS §6), so a DRAFT/PENDING_REVIEW showroom is included too, unlike listApprovedShowrooms(). */
export async function listShowroomsByIds(showroomIds: string[]): Promise<Showroom[]> {
  if (showroomIds.length === 0) return [];
  const { data, error } = await supabase.from('showrooms').select('*').in('id', showroomIds);
  if (error) throw toAppError(error);
  return data ?? [];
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

// ----------------------------------------------------------------------------
// Dealer-side showroom/branch/staff management (Prompt 32 Phase H). Every
// write below is already permitted by showrooms_update/showroom_branches_*/
// showroom_staff_* RLS (manages_showroom() -- owner or an ACTIVE MANAGER,
// narrower than plain showroom membership, §6) -- this is client wiring,
// not a new trust boundary.
// ----------------------------------------------------------------------------

export interface UpdateShowroomInput {
  name?: string;
  description?: string | null;
  phone?: string | null;
  whatsappNumber?: string | null;
  email?: string | null;
}

export async function updateShowroom(
  showroomId: string,
  input: UpdateShowroomInput,
): Promise<Showroom> {
  const updates: ShowroomUpdate = {
    name: input.name,
    description: input.description,
    phone: input.phone,
    whatsapp_number: input.whatsappNumber,
    email: input.email,
  };
  for (const key of Object.keys(updates) as (keyof ShowroomUpdate)[]) {
    if (updates[key] === undefined) delete updates[key];
  }
  const { data, error } = await supabase
    .from('showrooms')
    .update(updates)
    .eq('id', showroomId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

/** {showroom_id}/{logo|cover} -- a fixed filename per showroom (upsert:true replaces it in place), same convention as uploadAvatar()'s {user_id}/avatar in auth.service.ts. */
export async function uploadShowroomLogo(
  showroomId: string,
  asset: { uri: string; mimeType?: string | null },
): Promise<string> {
  const path = buildStoragePath(showroomId, 'logo');
  const extension = asset.mimeType?.split('/').pop() || 'jpg';
  await uploadImageAsset('showroom-images', path, asset.uri, resolveImageContentType(extension), {
    upsert: true,
  });
  const { error } = await supabase
    .from('showrooms')
    .update({ logo_url: path })
    .eq('id', showroomId);
  if (error) throw toAppError(error);
  return path;
}

export async function uploadShowroomCover(
  showroomId: string,
  asset: { uri: string; mimeType?: string | null },
): Promise<string> {
  const path = buildStoragePath(showroomId, 'cover');
  const extension = asset.mimeType?.split('/').pop() || 'jpg';
  await uploadImageAsset('showroom-images', path, asset.uri, resolveImageContentType(extension), {
    upsert: true,
  });
  const { error } = await supabase
    .from('showrooms')
    .update({ cover_image_url: path })
    .eq('id', showroomId);
  if (error) throw toAppError(error);
  return path;
}

/** The Branches management screen's own list -- unlike listShowroomBranches() (public-facing, active-only), this includes inactive branches so a manager can find and reactivate one. */
export async function listAllShowroomBranches(showroomId: string): Promise<ShowroomBranch[]> {
  const { data, error } = await supabase
    .from('showroom_branches')
    .select('*')
    .eq('showroom_id', showroomId)
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw toAppError(error);
  return data ?? [];
}

export interface BranchInput {
  showroomId: string;
  name: string;
  governorate: IraqGovernorate;
  addressLine: string;
  phone: string | null;
  isPrimary: boolean;
  workingHours: WorkingHours;
}

/** No partial-unique index enforces "one primary branch" server-side (unlike car_images' cover), so the app layer keeps that invariant honest itself -- same two-phase-clear-then-set discipline as setCoverImage() in cars.service.ts. */
async function clearPrimaryBranch(showroomId: string): Promise<void> {
  const { error } = await supabase
    .from('showroom_branches')
    .update({ is_primary: false })
    .eq('showroom_id', showroomId)
    .eq('is_primary', true);
  if (error) throw toAppError(error);
}

export async function createBranch(input: BranchInput): Promise<ShowroomBranch> {
  if (input.isPrimary) await clearPrimaryBranch(input.showroomId);
  const { data, error } = await supabase
    .from('showroom_branches')
    .insert({
      showroom_id: input.showroomId,
      name: input.name,
      governorate: input.governorate,
      address_line: input.addressLine,
      phone: input.phone,
      is_primary: input.isPrimary,
      working_hours: input.workingHours as Json,
    })
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export type BranchUpdateInput = Partial<Omit<BranchInput, 'showroomId'>>;

export async function updateBranch(
  branchId: string,
  showroomId: string,
  input: BranchUpdateInput,
): Promise<ShowroomBranch> {
  if (input.isPrimary) await clearPrimaryBranch(showroomId);
  const updates: ShowroomBranchUpdate = {
    name: input.name,
    governorate: input.governorate,
    address_line: input.addressLine,
    phone: input.phone,
    is_primary: input.isPrimary,
    working_hours: input.workingHours as Json | undefined,
  };
  for (const key of Object.keys(updates) as (keyof ShowroomBranchUpdate)[]) {
    if (updates[key] === undefined) delete updates[key];
  }
  const { data, error } = await supabase
    .from('showroom_branches')
    .update(updates)
    .eq('id', branchId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

/** Branches are deactivated, never hard-deleted -- matches the admin app's own setBranchActive() (dealers.service.ts), and keeps every car/appointment that already references this branch_id intact. */
export async function setBranchActive(branchId: string, isActive: boolean): Promise<void> {
  const { error } = await supabase
    .from('showroom_branches')
    .update({ is_active: isActive })
    .eq('id', branchId);
  if (error) throw toAppError(error);
}


