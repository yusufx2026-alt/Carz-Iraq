import { supabase } from '@/lib/supabase';
import type { Payment, Subscription, SubscriptionPlan } from '@/types/billing';
import { toAppError } from '@/utils/errors';

export interface SubscriptionUsage {
  listings: number;
  branches: number;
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

  const [listingsResult, branchesResult] = await Promise.all([
    supabase
      .from('cars')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', showroomId)
      .in('status', ['PENDING_REVIEW', 'APPROVED', 'PUBLISHED', 'RESERVED']),
    supabase
      .from('showroom_branches')
      .select('id', { count: 'exact', head: true })
      .eq('showroom_id', showroomId),
  ]);
  if (listingsResult.error) throw toAppError(listingsResult.error);
  if (branchesResult.error) throw toAppError(branchesResult.error);

  return {
    subscription,
    plan,
    usage: {
      listings: listingsResult.count ?? 0,
      branches: branchesResult.count ?? 0,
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
 * The only path a plan-change request can travel: subscriptions has no
 * client-write policy (by design, see getSubscriptionSummary's comment), so
 * this calls request_plan_change() -- a SECURITY DEFINER RPC that notifies
 * every super admin instead of mutating the row directly.
 */
export async function requestPlanChange(showroomId: string, requestedPlanId: string): Promise<void> {
  const { error } = await supabase.rpc('request_plan_change', {
    p_showroom_id: showroomId,
    p_requested_plan_id: requestedPlanId,
  });
  if (error) throw toAppError(error);
}


