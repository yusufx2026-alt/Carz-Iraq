import type { IraqGovernorate } from '@/constants/app';
import { supabase } from '@/lib/supabase';
import type { Json } from '@/types/database.types';
import type { Dealer } from '@/types/dealer';
import type { Showroom, WorkingHours } from '@/types/showroom';
import { toAppError } from '@/utils/errors';
import { uploadShowroomCover, uploadShowroomLogo } from './showrooms.service';

export interface DealerApplication {
  dealer: Dealer | null;
  /** The dealer's first/primary showroom -- the only one that exists during onboarding. */
  showroom: Showroom | null;
}

/** Backs the (dealer)/_layout.tsx gate -- see its own header comment for the full state table. */
export async function getMyDealerApplication(ownerId: string): Promise<DealerApplication> {
  const { data: dealer, error: dealerError } = await supabase
    .from('dealers')
    .select('*')
    .eq('owner_id', ownerId)
    .maybeSingle();
  if (dealerError) throw toAppError(dealerError);
  if (!dealer) return { dealer: null, showroom: null };

  const { data: showroom, error: showroomError } = await supabase
    .from('showrooms')
    .select('*')
    .eq('dealer_id', dealer.id)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (showroomError) throw toAppError(showroomError);

  return { dealer, showroom };
}

export interface DealerApplicationInput {
  ownerId: string;
  dealer: {
    businessName: string;
    businessRegistrationNumber?: string;
    taxNumber?: string;
  };
  showroom: {
    name: string;
    slug: string;
    description?: string;
    phone?: string;
    whatsappNumber?: string;
    email?: string;
    logo?: { uri: string; mimeType?: string | null };
    cover?: { uri: string; mimeType?: string | null };
  };
  branch: {
    name: string;
    governorate: IraqGovernorate;
    addressLine: string;
    phone?: string;
    workingHours: WorkingHours;
  };
}

/**
 * The full onboarding chain: dealers (owner-insert, RLS §6) -> showrooms
 * (dealer-owner-insert, DRAFT only) -> showroom_branches (owner passes
 * manages_showroom() without needing a showroom_staff row, §6/RLS helpers)
 * -> submit (DRAFT -> PENDING_REVIEW, dealer-doable per
 * prevent_showroom_status_self_approval -- only *entering*
 * APPROVED/REJECTED/SUSPENDED needs an admin). enforce_branch_limit()
 * (20260816092600) allows this first branch even with no subscription yet,
 * falling back to the FREE plan's own limit.
 *
 * Four sequential writes with no client-side transaction wrapping them
 * (Supabase's REST surface doesn't offer one) -- a network failure between
 * any two steps must not corrupt a retry. Each step re-checks for its own
 * already-created row (by the unique `dealers.owner_id` / first showroom
 * under that dealer / first branch under that showroom) before inserting,
 * so calling this again after a partial failure resumes rather than
 * hitting a unique-constraint violation or creating duplicates.
 */
export async function submitDealerApplication(
  input: DealerApplicationInput,
): Promise<{ dealerId: string; showroomId: string }> {
  let dealerId: string;
  const { data: existingDealer, error: existingDealerError } = await supabase
    .from('dealers')
    .select('id')
    .eq('owner_id', input.ownerId)
    .maybeSingle();
  if (existingDealerError) throw toAppError(existingDealerError);
  if (existingDealer) {
    dealerId = existingDealer.id;
  } else {
    const { data: dealer, error: dealerError } = await supabase
      .from('dealers')
      .insert({
        owner_id: input.ownerId,
        business_name: input.dealer.businessName,
        business_registration_number: input.dealer.businessRegistrationNumber || null,
        tax_number: input.dealer.taxNumber || null,
      })
      .select('id')
      .single();
    if (dealerError) throw toAppError(dealerError);
    dealerId = dealer.id;
  }

  let showroomId: string;
  const { data: existingShowroom, error: existingShowroomError } = await supabase
    .from('showrooms')
    .select('id')
    .eq('dealer_id', dealerId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (existingShowroomError) throw toAppError(existingShowroomError);
  if (existingShowroom) {
    showroomId = existingShowroom.id;
  } else {
    const { data: showroom, error: showroomError } = await supabase
      .from('showrooms')
      .insert({
        dealer_id: dealerId,
        name: input.showroom.name,
        slug: input.showroom.slug,
        description: input.showroom.description || null,
        phone: input.showroom.phone || null,
        whatsapp_number: input.showroom.whatsappNumber || null,
        email: input.showroom.email || null,
      })
      .select('id')
      .single();
    if (showroomError) throw toAppError(showroomError);
    showroomId = showroom.id;
  }

  if (input.showroom.logo) {
    await uploadShowroomLogo(showroomId, input.showroom.logo);
  }
  if (input.showroom.cover) {
    await uploadShowroomCover(showroomId, input.showroom.cover);
  }

  const { count: existingBranchCount, error: existingBranchError } = await supabase
    .from('showroom_branches')
    .select('id', { count: 'exact', head: true })
    .eq('showroom_id', showroomId);
  if (existingBranchError) throw toAppError(existingBranchError);
  if (!existingBranchCount) {
    const { error: branchError } = await supabase.from('showroom_branches').insert({
      showroom_id: showroomId,
      name: input.branch.name,
      governorate: input.branch.governorate,
      address_line: input.branch.addressLine,
      phone: input.branch.phone || null,
      working_hours: input.branch.workingHours as Json,
      is_primary: true,
    });
    if (branchError) throw toAppError(branchError);
  }

  const { error: submitError } = await supabase
    .from('showrooms')
    .update({ status: 'PENDING_REVIEW' })
    .eq('id', showroomId)
    .eq('status', 'DRAFT');
  if (submitError) throw toAppError(submitError);

  return { dealerId, showroomId };
}

export interface UpdateDealerInfoInput {
  businessName: string;
  businessRegistrationNumber?: string;
  taxNumber?: string;
}

/**
 * Business-details self-edit, distinct from verification_status itself --
 * dealers_update RLS (owner_id = auth.uid()) permits this write, but
 * prevent_dealer_verification_self_approval() (20260816090300) blocks any
 * change to verification_status on the same row, so this can never double
 * as a self-approval path.
 */
export async function updateDealerInfo(
  dealerId: string,
  input: UpdateDealerInfoInput,
): Promise<void> {
  const { error } = await supabase
    .from('dealers')
    .update({
      business_name: input.businessName,
      business_registration_number: input.businessRegistrationNumber || null,
      tax_number: input.taxNumber || null,
    })
    .eq('id', dealerId);
  if (error) throw toAppError(error);
}

export interface ResubmitShowroomInput {
  name: string;
  slug: string;
  description?: string;
  phone?: string;
  whatsappNumber?: string;
  email?: string;
}

/**
 * A REJECTED showroom's dealer-fixable path back into the queue -- see the
 * layout gate's own comment on why REJECTED -> PENDING_REVIEW is a single
 * dealer-doable update (only *entering* REJECTED itself needs an admin).
 */
export async function resubmitShowroom(
  showroomId: string,
  updates: ResubmitShowroomInput,
): Promise<void> {
  const { error } = await supabase
    .from('showrooms')
    .update({
      name: updates.name,
      slug: updates.slug,
      description: updates.description || null,
      phone: updates.phone || null,
      whatsapp_number: updates.whatsappNumber || null,
      email: updates.email || null,
      status: 'PENDING_REVIEW',
    })
    .eq('id', showroomId);
  if (error) throw toAppError(error);
}
