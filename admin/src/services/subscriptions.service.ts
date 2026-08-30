import type { CurrencyCode } from '@/constants/currency';
import type {
  PaymentMethodEnum,
  PaymentStatusEnum,
  SubscriptionStatusEnum,
} from '@/types/database.types';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

export type SubscriptionListStatusFilter = SubscriptionStatusEnum | 'all';

export interface SubscriptionListParams {
  search: string;
  status: SubscriptionListStatusFilter;
  page: number;
  pageSize: number;
}

type Subscription =
  import('@/types/database.types').Database['public']['Tables']['subscriptions']['Row'];

export interface SubscriptionListRow {
  subscription: Subscription;
  showroomName: string | null;
  dealerName: string | null;
  planName: string | null;
}

export interface SubscriptionListResult {
  rows: SubscriptionListRow[];
  totalCount: number;
}

function sanitizeForOrFilter(term: string): string {
  return term.replace(/[,()]/g, '');
}

/**
 * subscriptions has no free-text field of its own -- "search" resolves a
 * showroom-name match first (same two-step shape as dealers.service.ts's
 * owner search), then filters by the resulting showroom_id list.
 */
export async function getSubscriptions(
  params: SubscriptionListParams,
): Promise<SubscriptionListResult> {
  let query = supabase.from('subscriptions').select('*', { count: 'exact' });

  if (params.status !== 'all') query = query.eq('status', params.status);

  const term = params.search.trim();
  if (term) {
    const sanitized = sanitizeForOrFilter(term);
    const { data: matchingShowrooms, error: showroomSearchError } = await supabase
      .from('showrooms')
      .select('id')
      .ilike('name', `%${sanitized}%`);
    if (showroomSearchError) throw toAppError(showroomSearchError);

    const showroomIds = (matchingShowrooms ?? []).map((showroom) => showroom.id);
    if (showroomIds.length === 0) return { rows: [], totalCount: 0 };
    query = query.in('showroom_id', showroomIds);
  }

  query = query.order('created_at', { ascending: false });

  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data: subscriptions, error, count } = await query;
  if (error) throw toAppError(error);
  if (!subscriptions || subscriptions.length === 0) return { rows: [], totalCount: count ?? 0 };

  const showroomIds = [...new Set(subscriptions.map((sub) => sub.showroom_id))];
  const planIds = [...new Set(subscriptions.map((sub) => sub.plan_id))];

  const [showroomsResult, plansResult] = await Promise.all([
    supabase.from('showrooms').select('id, name, dealer_id').in('id', showroomIds),
    supabase.from('subscription_plans').select('id, name').in('id', planIds),
  ]);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);
  if (plansResult.error) throw toAppError(plansResult.error);

  const dealerIds = [...new Set(showroomsResult.data.map((showroom) => showroom.dealer_id))];
  const dealersResult = await supabase
    .from('dealers')
    .select('id, business_name')
    .in('id', dealerIds);
  if (dealersResult.error) throw toAppError(dealersResult.error);

  const showroomById = new Map(showroomsResult.data.map((showroom) => [showroom.id, showroom]));
  const dealerNameById = new Map(
    dealersResult.data.map((dealer) => [dealer.id, dealer.business_name]),
  );
  const planNameById = new Map(plansResult.data.map((plan) => [plan.id, plan.name]));

  const rows: SubscriptionListRow[] = subscriptions.map((subscription) => {
    const showroom = showroomById.get(subscription.showroom_id);
    return {
      subscription,
      showroomName: showroom?.name ?? null,
      dealerName: showroom ? (dealerNameById.get(showroom.dealer_id) ?? null) : null,
      planName: planNameById.get(subscription.plan_id) ?? null,
    };
  });

  return { rows, totalCount: count ?? 0 };
}

export interface SubscriptionStatistics {
  total: number;
  trialing: number;
  active: number;
  pastDue: number;
  suspended: number;
  canceled: number;
  expired: number;
}

export async function getSubscriptionStatistics(): Promise<SubscriptionStatistics> {
  const headCount = () =>
    supabase.from('subscriptions').select('*', { count: 'exact', head: true });

  const [total, trialing, active, pastDue, suspended, canceled, expired] = await Promise.all([
    headCount(),
    headCount().eq('status', 'TRIALING'),
    headCount().eq('status', 'ACTIVE'),
    headCount().eq('status', 'PAST_DUE'),
    headCount().eq('status', 'SUSPENDED'),
    headCount().eq('status', 'CANCELED'),
    headCount().eq('status', 'EXPIRED'),
  ]);

  for (const result of [total, trialing, active, pastDue, suspended, canceled, expired]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    total: total.count ?? 0,
    trialing: trialing.count ?? 0,
    active: active.count ?? 0,
    pastDue: pastDue.count ?? 0,
    suspended: suspended.count ?? 0,
    canceled: canceled.count ?? 0,
    expired: expired.count ?? 0,
  };
}

export interface SubscriptionPayment {
  id: string;
  amount: number;
  currency: CurrencyCode;
  method: PaymentMethodEnum;
  status: PaymentStatusEnum;
  paid_at: string | null;
  created_at: string;
}

export interface SubscriptionDetail {
  subscription: Subscription;
  showroomName: string | null;
  dealerId: string | null;
  dealerName: string | null;
  planName: string | null;
  payments: SubscriptionPayment[];
}

export async function getSubscription(subscriptionId: string): Promise<SubscriptionDetail> {
  const { data: subscription, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('id', subscriptionId)
    .single();
  if (error) throw toAppError(error);

  const [showroomResult, planResult, paymentsResult] = await Promise.all([
    supabase
      .from('showrooms')
      .select('name, dealer_id')
      .eq('id', subscription.showroom_id)
      .maybeSingle(),
    supabase.from('subscription_plans').select('name').eq('id', subscription.plan_id).maybeSingle(),
    supabase
      .from('payments')
      .select('id, amount, currency, method, status, paid_at, created_at')
      .eq('subscription_id', subscriptionId)
      .order('created_at', { ascending: false }),
  ]);
  if (showroomResult.error) throw toAppError(showroomResult.error);
  if (planResult.error) throw toAppError(planResult.error);
  if (paymentsResult.error) throw toAppError(paymentsResult.error);

  let dealerName: string | null = null;
  if (showroomResult.data) {
    const { data, error: dealerError } = await supabase
      .from('dealers')
      .select('business_name')
      .eq('id', showroomResult.data.dealer_id)
      .maybeSingle();
    if (dealerError) throw toAppError(dealerError);
    dealerName = data?.business_name ?? null;
  }

  return {
    subscription,
    showroomName: showroomResult.data?.name ?? null,
    dealerId: showroomResult.data?.dealer_id ?? null,
    dealerName,
    planName: planResult.data?.name ?? null,
    payments: paymentsResult.data ?? [],
  };
}

// ----------------------------------------------------------------------------
// Mutations -- plain status updates through subscriptions_admin_write
// (is_admin()) + validate_subscription_status_transition() (rejects any
// edge outside the real graph) + audit_subscription_status_change() (writes
// the audit row unconditionally). No separate "admin API": same principle
// as every other module.
// ----------------------------------------------------------------------------

async function setSubscriptionStatus(
  subscriptionId: string,
  status: SubscriptionStatusEnum,
): Promise<Subscription> {
  const { data, error } = await supabase
    .from('subscriptions')
    .update({ status })
    .eq('id', subscriptionId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export const suspendSubscription = (subscriptionId: string) =>
  setSubscriptionStatus(subscriptionId, 'SUSPENDED');
export const cancelSubscription = (subscriptionId: string) =>
  setSubscriptionStatus(subscriptionId, 'CANCELED');
export const reactivateSubscription = (subscriptionId: string) =>
  setSubscriptionStatus(subscriptionId, 'ACTIVE');
