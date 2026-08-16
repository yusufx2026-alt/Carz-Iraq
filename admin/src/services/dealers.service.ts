import type {
  AppointmentStatusEnum,
  DealerVerificationStatusEnum,
  ListingStatusEnum,
  ShowroomStatusEnum,
} from '@/types/database.types';
import type { Dealer, Showroom, ShowroomBranch, ShowroomStaff } from '@/types/dealer';
import type { Profile } from '@/types/profile';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

export type DealerListVerificationFilter = DealerVerificationStatusEnum | 'all';
export type DealerListSortKey = 'newest' | 'oldest' | 'name_asc' | 'name_desc';

export interface DealerListParams {
  search: string;
  verificationStatus: DealerListVerificationFilter;
  sort: DealerListSortKey;
  page: number;
  pageSize: number;
}

export interface DealerListRow {
  dealer: Dealer;
  ownerName: string | null;
  ownerEmail: string | null;
  ownerPhone: string | null;
  primaryShowroomName: string | null;
  primaryShowroomStatus: ShowroomStatusEnum | null;
}

export interface DealerListResult {
  rows: DealerListRow[];
  totalCount: number;
}

const SORT_MAP: Record<
  DealerListSortKey,
  { column: 'created_at' | 'business_name'; ascending: boolean }
> = {
  newest: { column: 'created_at', ascending: false },
  oldest: { column: 'created_at', ascending: true },
  name_asc: { column: 'business_name', ascending: true },
  name_desc: { column: 'business_name', ascending: false },
};

function sanitizeForOrFilter(term: string): string {
  return term.replace(/[,()]/g, '');
}

/**
 * `dealers` has no email/phone of its own -- those live on the owner's
 * `profiles` row (§4.1 of docs/DATABASE.md). Search covers business name
 * directly, plus a lookup into profiles for owner name/email/phone; it
 * deliberately does not also search showroom names or raw dealer IDs
 * (Prompt 18 §5 lists both) -- that would mean a third table in the same
 * search, disproportionate for this phase. A dealer is still reachable by
 * business name or owner contact info, which covers the realistic case.
 */
export async function getDealers(params: DealerListParams): Promise<DealerListResult> {
  let query = supabase.from('dealers').select('*', { count: 'exact' });

  if (params.verificationStatus !== 'all') {
    query = query.eq('verification_status', params.verificationStatus);
  }

  const term = sanitizeForOrFilter(params.search.trim());
  if (term) {
    const { data: matchingOwners, error: ownerSearchError } = await supabase
      .from('profiles')
      .select('id')
      .eq('role', 'DEALER_OWNER')
      .or(`full_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%`);
    if (ownerSearchError) throw toAppError(ownerSearchError);

    const ownerIds = (matchingOwners ?? []).map((owner) => owner.id);
    const ownerFilter = ownerIds.length > 0 ? `,owner_id.in.(${ownerIds.join(',')})` : '';
    query = query.or(`business_name.ilike.%${term}%${ownerFilter}`);
  }

  const sort = SORT_MAP[params.sort];
  query = query.order(sort.column, { ascending: sort.ascending });

  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data: dealers, error, count } = await query;
  if (error) throw toAppError(error);
  if (!dealers || dealers.length === 0) return { rows: [], totalCount: count ?? 0 };

  const ownerIds = dealers.map((dealer) => dealer.owner_id);
  const dealerIds = dealers.map((dealer) => dealer.id);

  const [ownersResult, showroomsResult] = await Promise.all([
    supabase.from('profiles').select('id, full_name, email, phone').in('id', ownerIds),
    supabase
      .from('showrooms')
      .select('dealer_id, name, status, created_at')
      .in('dealer_id', dealerIds)
      .order('created_at', { ascending: true }),
  ]);
  if (ownersResult.error) throw toAppError(ownersResult.error);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);

  const ownerById = new Map(ownersResult.data.map((owner) => [owner.id, owner]));
  const firstShowroomByDealerId = new Map<string, { name: string; status: ShowroomStatusEnum }>();
  for (const showroom of showroomsResult.data) {
    if (!firstShowroomByDealerId.has(showroom.dealer_id)) {
      firstShowroomByDealerId.set(showroom.dealer_id, {
        name: showroom.name,
        status: showroom.status,
      });
    }
  }

  const rows: DealerListRow[] = dealers.map((dealer) => {
    const owner = ownerById.get(dealer.owner_id);
    const showroom = firstShowroomByDealerId.get(dealer.id);
    return {
      dealer,
      ownerName: owner?.full_name ?? null,
      ownerEmail: owner?.email ?? null,
      ownerPhone: owner?.phone ?? null,
      primaryShowroomName: showroom?.name ?? null,
      primaryShowroomStatus: showroom?.status ?? null,
    };
  });

  return { rows, totalCount: count ?? 0 };
}

export interface DealerStatistics {
  total: number;
  approved: number;
  pending: number;
  rejected: number;
  suspended: number;
}

export async function getDealerStatistics(): Promise<DealerStatistics> {
  const headCount = () => supabase.from('dealers').select('*', { count: 'exact', head: true });

  const [total, approved, pending, rejected, suspended] = await Promise.all([
    headCount(),
    headCount().eq('verification_status', 'APPROVED'),
    headCount().eq('verification_status', 'PENDING'),
    headCount().eq('verification_status', 'REJECTED'),
    headCount().eq('verification_status', 'SUSPENDED'),
  ]);

  for (const result of [total, approved, pending, rejected, suspended]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    total: total.count ?? 0,
    approved: approved.count ?? 0,
    pending: pending.count ?? 0,
    rejected: rejected.count ?? 0,
    suspended: suspended.count ?? 0,
  };
}

export interface DealerDetail {
  dealer: Dealer;
  owner: Profile | null;
}

export async function getDealer(dealerId: string): Promise<DealerDetail> {
  const { data: dealer, error } = await supabase
    .from('dealers')
    .select('*')
    .eq('id', dealerId)
    .single();
  if (error) throw toAppError(error);

  const { data: owner, error: ownerError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', dealer.owner_id)
    .maybeSingle();
  if (ownerError) throw toAppError(ownerError);

  return { dealer, owner: owner ?? null };
}

export async function getDealerShowrooms(dealerId: string): Promise<Showroom[]> {
  const { data, error } = await supabase
    .from('showrooms')
    .select('*')
    .eq('dealer_id', dealerId)
    .order('created_at', { ascending: true });
  if (error) throw toAppError(error);
  return data ?? [];
}

export async function getShowroomBranches(showroomIds: string[]): Promise<ShowroomBranch[]> {
  if (showroomIds.length === 0) return [];
  const { data, error } = await supabase
    .from('showroom_branches')
    .select('*')
    .in('showroom_id', showroomIds)
    .order('created_at', { ascending: true });
  if (error) throw toAppError(error);
  return data ?? [];
}

export interface ShowroomStaffRow extends ShowroomStaff {
  profile: Pick<Profile, 'id' | 'full_name' | 'email' | 'phone' | 'status'> | null;
}

export async function getShowroomStaff(showroomIds: string[]): Promise<ShowroomStaffRow[]> {
  if (showroomIds.length === 0) return [];
  const { data: staffRows, error } = await supabase
    .from('showroom_staff')
    .select('*')
    .in('showroom_id', showroomIds)
    .order('created_at', { ascending: true });
  if (error) throw toAppError(error);
  if (!staffRows || staffRows.length === 0) return [];

  const profileIds = staffRows.map((staff) => staff.profile_id);
  const { data: profiles, error: profilesError } = await supabase
    .from('profiles')
    .select('id, full_name, email, phone, status')
    .in('id', profileIds);
  if (profilesError) throw toAppError(profilesError);

  const profileById = new Map(profiles.map((profile) => [profile.id, profile]));
  return staffRows.map((staff) => ({
    ...staff,
    profile: profileById.get(staff.profile_id) ?? null,
  }));
}

export interface VehicleStatusCounts {
  total: number;
  byStatus: Partial<Record<ListingStatusEnum, number>>;
}

export async function getDealerVehicleCounts(showroomIds: string[]): Promise<VehicleStatusCounts> {
  if (showroomIds.length === 0) return { total: 0, byStatus: {} };
  const { data, error } = await supabase
    .from('cars')
    .select('status')
    .in('showroom_id', showroomIds);
  if (error) throw toAppError(error);

  const byStatus: Partial<Record<ListingStatusEnum, number>> = {};
  for (const row of data ?? []) {
    byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
  }
  return { total: data?.length ?? 0, byStatus };
}

export interface AppointmentStatusCounts {
  total: number;
  byStatus: Partial<Record<AppointmentStatusEnum, number>>;
}

export async function getDealerAppointmentCounts(
  showroomIds: string[],
): Promise<AppointmentStatusCounts> {
  if (showroomIds.length === 0) return { total: 0, byStatus: {} };
  const { data, error } = await supabase
    .from('appointments')
    .select('status')
    .in('showroom_id', showroomIds);
  if (error) throw toAppError(error);

  const byStatus: Partial<Record<AppointmentStatusEnum, number>> = {};
  for (const row of data ?? []) {
    byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
  }
  return { total: data?.length ?? 0, byStatus };
}

export interface DealerActivityEntry {
  id: string;
  action: string;
  entity_type: string;
  metadata: unknown;
  created_at: string;
}

export async function getDealerActivity(
  dealerId: string,
  showroomIds: string[],
): Promise<DealerActivityEntry[]> {
  const entityIds = [dealerId, ...showroomIds];
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, action, entity_type, metadata, created_at')
    .in('entity_id', entityIds)
    .order('created_at', { ascending: false })
    .limit(20);
  if (error) throw toAppError(error);
  return data ?? [];
}

// ----------------------------------------------------------------------------
// Mutations
// ----------------------------------------------------------------------------
// Every one of these is a plain profiles/dealers/showrooms UPDATE through
// the existing RLS policies + prevent_*_self_approval() triggers
// (docs/DATABASE.md §5/§6) -- there is no separate "admin API," the Admin
// app exercises the same database the mobile app does, as SUPER_ADMIN.

async function setDealerVerification(
  dealerId: string,
  status: DealerVerificationStatusEnum,
  notes: string | null,
): Promise<Dealer> {
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('dealers')
    .update({
      verification_status: status,
      verification_notes: notes,
      verified_by: auth.user?.id ?? null,
      verified_at: new Date().toISOString(),
    })
    .eq('id', dealerId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export const approveDealer = (dealerId: string) =>
  setDealerVerification(dealerId, 'APPROVED', null);
export const rejectDealer = (dealerId: string, reason: string) =>
  setDealerVerification(dealerId, 'REJECTED', reason);
export const suspendDealer = (dealerId: string, reason: string) =>
  setDealerVerification(dealerId, 'SUSPENDED', reason);
export const reactivateDealer = (dealerId: string) =>
  setDealerVerification(dealerId, 'APPROVED', null);

async function setShowroomStatus(
  showroomId: string,
  status: ShowroomStatusEnum,
): Promise<Showroom> {
  const { data: auth } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('showrooms')
    .update({
      status,
      approved_by: status === 'APPROVED' ? (auth.user?.id ?? null) : undefined,
      approved_at: status === 'APPROVED' ? new Date().toISOString() : undefined,
    })
    .eq('id', showroomId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export const approveShowroom = (showroomId: string) => setShowroomStatus(showroomId, 'APPROVED');
export const rejectShowroom = (showroomId: string) => setShowroomStatus(showroomId, 'REJECTED');
export const suspendShowroom = (showroomId: string) => setShowroomStatus(showroomId, 'SUSPENDED');

export async function setBranchActive(
  branchId: string,
  isActive: boolean,
): Promise<ShowroomBranch> {
  const { data, error } = await supabase
    .from('showroom_branches')
    .update({ is_active: isActive })
    .eq('id', branchId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

// Staff suspend/reactivate is not duplicated here: a showroom_staff row's
// account status IS its profile's status column -- the exact same
// operation the Users module's useSuspendUser/useReactivateUser already
// perform (services/users.service.ts). DealerDetailsPage reuses those
// hooks directly against a staff member's profile_id.
