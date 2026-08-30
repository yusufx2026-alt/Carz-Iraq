import type { PaymentStatusEnum } from '@/types/database.types';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

export type PaymentListStatusFilter = PaymentStatusEnum | 'all';

export interface PaymentListParams {
  search: string;
  status: PaymentListStatusFilter;
  page: number;
  pageSize: number;
}

type Payment = import('@/types/database.types').Database['public']['Tables']['payments']['Row'];

export interface PaymentListRow {
  payment: Payment;
  showroomName: string | null;
  dealerName: string | null;
  planName: string | null;
}

export interface PaymentListResult {
  rows: PaymentListRow[];
  totalCount: number;
}

function sanitizeForOrFilter(term: string): string {
  return term.replace(/[,()]/g, '');
}

/**
 * external_reference (a gateway/bank reference number) is the one real
 * free-text field payments has; a showroom-name match (same two-step shape
 * as subscriptions.service.ts) covers the "find this dealer's payments"
 * case a raw reference number search would miss.
 */
export async function getPayments(params: PaymentListParams): Promise<PaymentListResult> {
  let query = supabase.from('payments').select('*', { count: 'exact' });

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
    const showroomFilter =
      showroomIds.length > 0 ? `,showroom_id.in.(${showroomIds.join(',')})` : '';
    query = query.or(`external_reference.ilike.%${sanitized}%${showroomFilter}`);
  }

  query = query.order('created_at', { ascending: false });

  const from = (params.page - 1) * params.pageSize;
  const to = from + params.pageSize - 1;
  query = query.range(from, to);

  const { data: payments, error, count } = await query;
  if (error) throw toAppError(error);
  if (!payments || payments.length === 0) return { rows: [], totalCount: count ?? 0 };

  const showroomIds = [...new Set(payments.map((payment) => payment.showroom_id))];
  const subscriptionIds = [
    ...new Set(
      payments.map((payment) => payment.subscription_id).filter((id): id is string => !!id),
    ),
  ];

  const [showroomsResult, subscriptionsResult] = await Promise.all([
    supabase.from('showrooms').select('id, name, dealer_id').in('id', showroomIds),
    subscriptionIds.length > 0
      ? supabase.from('subscriptions').select('id, plan_id').in('id', subscriptionIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (showroomsResult.error) throw toAppError(showroomsResult.error);
  if (subscriptionsResult.error) throw toAppError(subscriptionsResult.error);

  const dealerIds = [...new Set(showroomsResult.data.map((showroom) => showroom.dealer_id))];
  const planIds = [
    ...new Set((subscriptionsResult.data ?? []).map((subscription) => subscription.plan_id)),
  ];

  const [dealersResult, plansResult] = await Promise.all([
    supabase.from('dealers').select('id, business_name').in('id', dealerIds),
    planIds.length > 0
      ? supabase.from('subscription_plans').select('id, name').in('id', planIds)
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (dealersResult.error) throw toAppError(dealersResult.error);
  if (plansResult.error) throw toAppError(plansResult.error);

  const showroomById = new Map(showroomsResult.data.map((showroom) => [showroom.id, showroom]));
  const dealerNameById = new Map(
    dealersResult.data.map((dealer) => [dealer.id, dealer.business_name]),
  );
  const planIdBySubscriptionId = new Map(
    (subscriptionsResult.data ?? []).map((subscription) => [subscription.id, subscription.plan_id]),
  );
  const planNameById = new Map((plansResult.data ?? []).map((plan) => [plan.id, plan.name]));

  const rows: PaymentListRow[] = payments.map((payment) => {
    const showroom = showroomById.get(payment.showroom_id);
    const planId = payment.subscription_id
      ? planIdBySubscriptionId.get(payment.subscription_id)
      : undefined;
    return {
      payment,
      showroomName: showroom?.name ?? null,
      dealerName: showroom ? (dealerNameById.get(showroom.dealer_id) ?? null) : null,
      planName: planId ? (planNameById.get(planId) ?? null) : null,
    };
  });

  return { rows, totalCount: count ?? 0 };
}

export interface PaymentStatistics {
  total: number;
  succeeded: number;
  pending: number;
  failed: number;
  refunded: number;
}

export async function getPaymentStatistics(): Promise<PaymentStatistics> {
  const headCount = () => supabase.from('payments').select('*', { count: 'exact', head: true });

  const [total, succeeded, pending, failed, refunded] = await Promise.all([
    headCount(),
    headCount().eq('status', 'SUCCEEDED'),
    headCount().eq('status', 'PENDING'),
    headCount().eq('status', 'FAILED'),
    headCount().eq('status', 'REFUNDED'),
  ]);

  for (const result of [total, succeeded, pending, failed, refunded]) {
    if (result.error) throw toAppError(result.error);
  }

  return {
    total: total.count ?? 0,
    succeeded: succeeded.count ?? 0,
    pending: pending.count ?? 0,
    failed: failed.count ?? 0,
    refunded: refunded.count ?? 0,
  };
}

export interface PaymentDetail {
  payment: Payment;
  showroomName: string | null;
  dealerId: string | null;
  dealerName: string | null;
  planName: string | null;
}

export async function getPayment(paymentId: string): Promise<PaymentDetail> {
  const { data: payment, error } = await supabase
    .from('payments')
    .select('*')
    .eq('id', paymentId)
    .single();
  if (error) throw toAppError(error);

  const [showroomResult, subscriptionResult] = await Promise.all([
    supabase
      .from('showrooms')
      .select('name, dealer_id')
      .eq('id', payment.showroom_id)
      .maybeSingle(),
    payment.subscription_id
      ? supabase
          .from('subscriptions')
          .select('plan_id')
          .eq('id', payment.subscription_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (showroomResult.error) throw toAppError(showroomResult.error);
  if (subscriptionResult.error) throw toAppError(subscriptionResult.error);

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

  let planName: string | null = null;
  if (subscriptionResult.data) {
    const { data, error: planError } = await supabase
      .from('subscription_plans')
      .select('name')
      .eq('id', subscriptionResult.data.plan_id)
      .maybeSingle();
    if (planError) throw toAppError(planError);
    planName = data?.name ?? null;
  }

  return {
    payment,
    showroomName: showroomResult.data?.name ?? null,
    dealerId: showroomResult.data?.dealer_id ?? null,
    dealerName,
    planName,
  };
}

/**
 * The only write path payments has -- SUPER_ADMIN-only, validated and
 * unconditionally audited inside verify_payment() itself (see
 * 20260816092700_admin_billing_and_moderation.sql). There is no plain
 * .update() fallback: payments carries no client insert/update RLS policy
 * at all.
 */
export async function verifyPayment(
  paymentId: string,
  decision: 'SUCCEEDED' | 'FAILED' | 'REFUNDED',
  note?: string,
): Promise<void> {
  const { error } = await supabase.rpc('verify_payment', {
    p_payment_id: paymentId,
    p_decision: decision,
    p_note: note || null,
  });
  if (error) throw toAppError(error);
}
