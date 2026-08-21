import { supabase } from '@/lib/supabase';
import type {
  Payment,
  Subscription,
  SubscriptionPlan,
} from '@/types/billing';
import type {
  Showroom,
  ShowroomBranch,
  ShowroomBranchInsert,
  ShowroomStaff,
  ShowroomUpdate,
} from '@/types/showroom';
import { toAppError } from '@/utils/errors';

export interface ShowroomStaffWithProfile extends ShowroomStaff {
  profile?: {
    id: string;
    full_name: string | null;
    email: string | null;
    phone: string | null;
    avatar_url: string | null;
  } | null;
}

export interface ShowroomPlanUsage {
  plan: SubscriptionPlan | null;
  subscription: Subscription | null;
  vehicleCount: number;
  maxVehicles: number;
  staffCount: number;
  maxStaff: number;
  branchCount: number;
  maxBranches: number;
}

export interface ShowroomAnalyticsSummary {
  vehicleViews: number;
  vehicleFavorites: number;
  inquiriesCount: number;
  appointmentsCount: number;
  requestsReceived: number;
  responsesSent: number;
  vehiclesSold: number;
  activeVehicles: number;
  pendingVehicles: number;
  totalVehicles: number;
}

export async function getShowroomDetails(showroomId: string): Promise<Showroom> {
  const { data, error } = await supabase
    .from('showrooms')
    .select('*')
    .eq('id', showroomId)
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function updateShowroomDetails(
  showroomId: string,
  updates: ShowroomUpdate,
): Promise<Showroom> {
  const { data, error } = await supabase
    .from('showrooms')
    .update(updates)
    .eq('id', showroomId)
    .select('*')
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function listShowroomBranches(showroomId: string): Promise<ShowroomBranch[]> {
  const { data, error } = await supabase
    .from('showroom_branches')
    .select('*')
    .eq('showroom_id', showroomId)
    .order('is_primary', { ascending: false });

  if (error) throw toAppError(error);
  return data ?? [];
}

export async function createShowroomBranch(branch: ShowroomBranchInsert): Promise<ShowroomBranch> {
  const { data, error } = await supabase
    .from('showroom_branches')
    .insert(branch)
    .select('*')
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function updateShowroomBranch(
  branchId: string,
  updates: Partial<ShowroomBranch>,
): Promise<ShowroomBranch> {
  const { data, error } = await supabase
    .from('showroom_branches')
    .update(updates)
    .eq('id', branchId)
    .select('*')
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function listShowroomStaff(showroomId: string): Promise<ShowroomStaffWithProfile[]> {
  const { data, error } = await supabase
    .from('showroom_staff')
    .select(`
      *,
      profile:profiles!profile_id(id, full_name, email, phone, avatar_url)
    `)
    .eq('showroom_id', showroomId)
    .order('created_at', { ascending: true });

  if (error) throw toAppError(error);
  return (data as any) ?? [];
}

export async function addShowroomStaff(staff: {
  showroom_id: string;
  profile_id: string;
  staff_role: 'MANAGER' | 'SALES_AGENT';
}): Promise<ShowroomStaff> {
  const { data, error } = await supabase
    .from('showroom_staff')
    .insert({
      ...staff,
      status: 'ACTIVE',
      joined_at: new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function updateStaffRole(
  staffId: string,
  role: 'MANAGER' | 'SALES_AGENT',
): Promise<ShowroomStaff> {
  const { data, error } = await supabase
    .from('showroom_staff')
    .update({ staff_role: role })
    .eq('id', staffId)
    .select('*')
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function deactivateStaff(staffId: string): Promise<ShowroomStaff> {
  const { data, error } = await supabase
    .from('showroom_staff')
    .update({ status: 'REMOVED' })
    .eq('id', staffId)
    .select('*')
    .single();

  if (error) throw toAppError(error);
  return data;
}

export async function getShowroomSubscription(showroomId: string): Promise<Subscription | null> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('showroom_id', showroomId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw toAppError(error);
  return data;
}

export async function listSubscriptionPlans(): Promise<SubscriptionPlan[]> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('is_active', true)
    .order('price_amount', { ascending: true });

  if (error) throw toAppError(error);
  return data ?? [];
}

export async function getShowroomPlanUsage(showroomId: string): Promise<ShowroomPlanUsage> {
  const [subResult, plansResult, carsResult, staffResult, branchesResult] = await Promise.all([
    supabase
      .from('subscriptions')
      .select('*')
      .eq('showroom_id', showroomId)
      .limit(1)
      .maybeSingle(),
    supabase.from('subscription_plans').select('*').eq('is_active', true),
    supabase
      .from('cars')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', showroomId)
      .not('status', 'eq', 'ARCHIVED'),
    supabase
      .from('showroom_branches')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', showroomId)
      .eq('is_active', true),
  ]);

  const subscription = subResult.data;
  const plans = plansResult.data ?? [];
  const plan = plans.find((p) => p.id === subscription?.plan_id) ?? plans[0] ?? null;

  return {
    plan,
    subscription,
    vehicleCount: carsResult.count ?? 0,
    maxVehicles: plan?.max_active_listings ?? 50,
    branchCount: branchesResult.count ?? 0,
    maxBranches: plan?.max_branches ?? 3,
  };
}

export async function listShowroomPayments(showroomId: string): Promise<Payment[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('showroom_id', showroomId)
    .order('created_at', { ascending: false });

  if (error) throw toAppError(error);
  return data ?? [];
}

export async function getShowroomAnalyticsSummary(
  showroomId: string,
): Promise<ShowroomAnalyticsSummary> {
  const [carsQuery, matchesQuery, responsesQuery] = await Promise.all([
    supabase
      .from('cars')
      .select('id, status, view_count, favorite_count, inquiry_count')
      .eq('showroom_id', showroomId),
    supabase
      .from('car_request_matches')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', showroomId),
    supabase
      .from('car_request_responses')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', showroomId),
  ]);

  const cars = carsQuery.data ?? [];

  const vehicleViews = cars.reduce((acc, c) => acc + (c.view_count || 0), 0);
  const vehicleFavorites = cars.reduce((acc, c) => acc + (c.favorite_count || 0), 0);
  const inquiriesCount = cars.reduce((acc, c) => acc + (c.inquiry_count || 0), 0);
  const activeVehicles = cars.filter((c) => c.status === 'PUBLISHED' || c.status === 'APPROVED').length;
  const pendingVehicles = cars.filter((c) => c.status === 'PENDING_REVIEW').length;
  const vehiclesSold = cars.filter((c) => c.status === 'SOLD').length;

  return {
    vehicleViews,
    vehicleFavorites,
    inquiriesCount,
    requestsReceived: matchesQuery.count ?? 0,
    responsesSent: responsesQuery.count ?? 0,
    vehiclesSold,
    activeVehicles,
    pendingVehicles,
    totalVehicles: cars.length,
  };
}
