import { supabase } from '@/lib/supabase';
import type { Payment, Subscription, SubscriptionPlan } from '@/types/billing';
import { toAppError } from '@/utils/errors';

export interface SubscriptionUsage {
  listings: number;
  branches: number;
  staff: number;
}

export interface SubscriptionSummary {
  subscription: Subscription | null;
  plan: SubscriptionPlan | null;
  usage: SubscriptionUsage;
}

/**
 * subscriptions/subscription_plans are readable by any showroom member
 * (RLS §6) but never client-writable -- provisioning is the
 * provision_default_subscription() trigger (20260816092600), upgrading is
 * admin-mediated (see the Subscription screen's own "request received, a
 * Carz Iraq team member will process this" flow, Phase I). This is a plain
 * read plus three real counts against the same tables the plan limit
 * triggers themselves compare against, so the UI and the enforcement it
 * describes can never silently disagree.
 */
export async function getSubscriptionSummary(showroomId: string): Promise<SubscriptionSummary> {
  const { data: subscription, error: subscriptionError } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('showroom_id', showroomId)
    .in('status', ['TRIALING', 'ACTIVE', 'PAST_DUE'])
    .maybeSingle();
  if (subscriptionError) throw toAppError(subscriptionError);

  let plan: SubscriptionPlan | null = null;
  if (subscription) {
    const { data, error } = await supabase
      .from('subscription_plans')
      .select('*')
      .eq('id', subscription.plan_id)
      .single();
    if (error) throw toAppError(error);
    plan = data;
  }

  const [listingsResult, branchesResult, staffResult] = await Promise.all([
    supabase
      .from('cars')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', showroomId)
      .in('status', ['PENDING_REVIEW', 'APPROVED', 'PUBLISHED', 'RESERVED']),
    supabase
      .from('showroom_branches')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', showroomId),
    supabase
      .from('showroom_staff')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', showroomId)
      .in('status', ['INVITED', 'ACTIVE']),
  ]);
  if (listingsResult.error) throw toAppError(listingsResult.error);
  if (branchesResult.error) throw toAppError(branchesResult.error);
  if (staffResult.error) throw toAppError(staffResult.error);

  return {
    subscription,
    plan,
    usage: {
      listings: listingsResult.count ?? 0,
      branches: branchesResult.count ?? 0,
      staff: staffResult.count ?? 0,
    },
  };
}

export async function listPlans(): Promise<SubscriptionPlan[]> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('is_active', true)
    .order('price_amount', { ascending: true });
  if (error) throw toAppError(error);
  return data ?? [];
}

export async function listPayments(showroomId: string): Promise<Payment[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('showroom_id', showroomId)
    .order('created_at', { ascending: false });
  if (error) throw toAppError(error);
  return data ?? [];
}

/**
 * Accepting a staff invite (Prompt 32 Phase H). Two plain sequential
 * updates, not an RPC -- showroom_staff UPDATE RLS already lets the
 * invitee flip their own row (`profile_id = auth.uid()`, §6), and profiles
 * UPDATE RLS already lets them update their own row. The only thing that
 * would otherwise block the role change is prevent_role_self_escalation()
 * (20260816092600_dealer_subscriptions_staff.sql, 2nd revision), which
 * this satisfies by construction: it only allows CUSTOMER -> DEALER_STAFF
 * once a real ACTIVE showroom_staff row already names this exact profile
 * -- so the staff row must flip to ACTIVE first, strictly before the role
 * update runs. Reordering these two calls would make the role update fail.
 */
export async function acceptStaffInvite(staffId: string, profileId: string): Promise<void> {
  const { error: staffError } = await supabase
    .from('showroom_staff')
    .update({ status: 'ACTIVE', joined_at: new Date().toISOString() })
    .eq('id', staffId);
  if (staffError) throw toAppError(staffError);

  const { error: profileError } = await supabase
    .from('profiles')
    .update({ role: 'DEALER_STAFF' })
    .eq('id', profileId);
  if (profileError) throw toAppError(profileError);
}

export async function declineStaffInvite(staffId: string): Promise<void> {
  const { error } = await supabase
    .from('showroom_staff')
    .update({ status: 'REMOVED' })
    .eq('id', staffId);
  if (error) throw toAppError(error);
}
