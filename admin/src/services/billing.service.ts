import type { PaymentMethodEnum, PaymentStatusEnum, SubscriptionStatusEnum } from '@/types/database.types';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

/**
 * `admin_create_plan`, `admin_update_plan`, and `admin_update_subscription_status`
 * are Postgres functions this admin app calls but that aren't in the
 * generated `Database['public']['Functions']` map yet -- calling `.rpc()`
 * directly on the typed client would reject the function name at compile
 * time, so these calls go through a narrowly-typed ad-hoc client instead.
 */
interface AdHocRpcClient {
  rpc: (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: unknown }>;
}

// ============================================================================
// Types
// ============================================================================

export interface SubscriptionPlan {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price_amount: number;
  price_currency: string;
  billing_interval: 'MONTHLY' | 'YEARLY';
  max_active_listings: number | null;
  max_branches: number | null;
  max_staff: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Subscription {
  id: string;
  showroom_id: string;
  plan_id: string;
  status: SubscriptionStatusEnum;
  current_period_start: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  canceled_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  plan_name?: string;
  plan_code?: string;
  plan_price_amount?: number;
  plan_price_currency?: string;
  plan_max_active_listings?: number | null;
  showroom_name?: string;
  dealer_business_name?: string;
}

export interface Payment {
  id: string;
  subscription_id: string | null;
  showroom_id: string;
  amount: number;
  currency: string;
  method: PaymentMethodEnum;
  status: PaymentStatusEnum;
  external_reference: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined
  showroom_name?: string;
  dealer_business_name?: string;
  plan_name?: string;
}

export interface Invoice {
  id: string;
  showroom_id: string;
  subscription_id: string | null;
  payment_id: string | null;
  amount: number;
  currency: string;
  status: PaymentStatusEnum;
  created_at: string;
  // Joined
  showroom_name?: string;
  dealer_business_name?: string;
  plan_name?: string;
}

// ============================================================================
// Plans
// ============================================================================

export type PlanStatusFilter = 'all' | 'active' | 'inactive';
export type PlanSortKey = 'newest' | 'oldest' | 'name_asc' | 'price_asc' | 'price_desc';

export interface PlanListParams {
  search: string;
  status: PlanStatusFilter;
  sort: PlanSortKey;
  page: number;
  pageSize: number;
}

export interface PlanListResult {
  rows: SubscriptionPlan[];
  totalCount: number;
}

export interface CreatePlanInput {
  code: string;
  name: string;
  description?: string;
  price_amount: number;
  price_currency: string;
  billing_interval: 'MONTHLY' | 'YEARLY';
  max_active_listings?: number | null;
  max_branches?: number | null;
  max_staff?: number | null;
  is_active: boolean;
}

export interface UpdatePlanInput {
  name?: string;
  description?: string;
  price_amount?: number;
  price_currency?: string;
  billing_interval?: 'MONTHLY' | 'YEARLY';
  max_active_listings?: number | null;
  max_branches?: number | null;
  max_staff?: number | null;
  is_active?: boolean;
}

const PLAN_SORT_MAP: Record<PlanSortKey, { column: string; ascending: boolean }> = {
  newest: { column: 'created_at', ascending: false },
  oldest: { column: 'created_at', ascending: true },
  name_asc: { column: 'name', ascending: true },
  price_asc: { column: 'price_amount', ascending: true },
  price_desc: { column: 'price_amount', ascending: false },
};

export async function getSubscriptionPlans(params: PlanListParams): Promise<PlanListResult> {
  let query = supabase.from('subscription_plans').select('*', { count: 'exact' });

  if (params.status === 'active') query = query.eq('is_active', true);
  if (params.status === 'inactive') query = query.eq('is_active', false);

  const term = params.search.trim();
  if (term) {
    query = query.or(`name.ilike.%${term}%,code.ilike.%${term}%`);
  }

  const sortConfig = PLAN_SORT_MAP[params.sort];
  query = query
    .order(sortConfig.column, { ascending: sortConfig.ascending })
    .range(params.page * params.pageSize, (params.page + 1) * params.pageSize - 1);

  const { data, error, count } = await query;
  if (error) throw toAppError(error);

  return {
    rows: (data ?? []) as SubscriptionPlan[],
    totalCount: count ?? 0,
  };
}

export async function getSubscriptionPlan(id: string): Promise<SubscriptionPlan> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw toAppError(error);
  return data as SubscriptionPlan;
}

export async function createSubscriptionPlan(input: CreatePlanInput): Promise<SubscriptionPlan> {
  const { data, error } = await (supabase as unknown as AdHocRpcClient).rpc('admin_create_plan', {
    p_code: input.code,
    p_name: input.name,
    p_description: input.description ?? null,
    p_price_amount: input.price_amount,
    p_price_currency: input.price_currency,
    p_billing_interval: input.billing_interval,
    p_max_active_listings: input.max_active_listings ?? null,
    p_max_branches: input.max_branches ?? null,
    p_max_staff: input.max_staff ?? null,
    p_is_active: input.is_active,
  });
  if (error) throw toAppError(error);
  return data as unknown as SubscriptionPlan;
}

export async function updateSubscriptionPlan(
  id: string,
  input: UpdatePlanInput,
): Promise<SubscriptionPlan> {
  const { data, error } = await (supabase as unknown as AdHocRpcClient).rpc('admin_update_plan', {
    p_id: id,
    p_name: input.name ?? null,
    p_description: input.description ?? null,
    p_price_amount: input.price_amount ?? null,
    p_price_currency: input.price_currency ?? null,
    p_billing_interval: input.billing_interval ?? null,
    p_max_active_listings: input.max_active_listings,
    p_max_branches: input.max_branches,
    p_max_staff: input.max_staff,
    p_is_active: input.is_active ?? null,
  });
  if (error) throw toAppError(error);
  return data as unknown as SubscriptionPlan;
}

// ============================================================================
// Subscriptions
// ============================================================================

export type SubscriptionStatusFilter = SubscriptionStatusEnum | 'all';
export type SubscriptionSortKey = 'newest' | 'oldest' | 'renewal_asc' | 'renewal_desc';

export interface SubscriptionListParams {
  search: string;
  status: SubscriptionStatusFilter;
  sort: SubscriptionSortKey;
  page: number;
  pageSize: number;
}

export interface SubscriptionListResult {
  rows: Subscription[];
  totalCount: number;
}

export async function getSubscriptions(
  params: SubscriptionListParams,
): Promise<SubscriptionListResult> {
  let query = supabase
    .from('subscriptions')
    .select(
      `
      *,
      subscription_plans!plan_id (name, code, price_amount, price_currency, max_active_listings),
      showrooms!showroom_id (
        name,
        dealers!dealer_id (business_name)
      )
    `,
      { count: 'exact' },
    );

  if (params.status !== 'all') {
    query = query.eq('status', params.status);
  }

  if (params.search.trim()) {
    // search by showroom name via related table
    const term = params.search.trim();
    const { data: showroomMatches } = await supabase
      .from('showrooms')
      .select('id')
      .ilike('name', `%${term}%`);
    const ids = (showroomMatches ?? []).map((s) => s.id);
    if (ids.length > 0) {
      query = query.in('showroom_id', ids);
    }
  }

  const sortCol =
    params.sort === 'newest'
      ? 'created_at'
      : params.sort === 'oldest'
        ? 'created_at'
        : 'current_period_end';
  const ascending = params.sort === 'oldest' || params.sort === 'renewal_asc';
  query = query
    .order(sortCol, { ascending })
    .range(params.page * params.pageSize, (params.page + 1) * params.pageSize - 1);

  const { data, error, count } = await query;
  if (error) throw toAppError(error);

  const rows: Subscription[] = (data ?? []).map((row: Record<string, unknown>) => {
    const plan = row['subscription_plans'] as
      | {
          name?: string;
          code?: string;
          price_amount?: number;
          price_currency?: string;
          max_active_listings?: number | null;
        }
      | null;
    const showroom = row['showrooms'] as
      | { name?: string; dealers?: { business_name?: string } }
      | null;
    return {
      ...(row as Omit<
        Subscription,
        | 'plan_name'
        | 'plan_code'
        | 'plan_price_amount'
        | 'plan_price_currency'
        | 'plan_max_active_listings'
        | 'showroom_name'
        | 'dealer_business_name'
      >),
      plan_name: plan?.name ?? undefined,
      plan_code: plan?.code ?? undefined,
      plan_price_amount: plan?.price_amount ?? undefined,
      plan_price_currency: plan?.price_currency ?? undefined,
      plan_max_active_listings: plan?.max_active_listings ?? null,
      showroom_name: showroom?.name ?? undefined,
      dealer_business_name: showroom?.dealers?.business_name ?? undefined,
    };
  });

  return { rows, totalCount: count ?? 0 };
}

export async function getSubscription(id: string): Promise<Subscription> {
  const { data, error } = await supabase
    .from('subscriptions')
    .select(
      `
      *,
      subscription_plans!plan_id (name, code, price_amount, price_currency, max_active_listings),
      showrooms!showroom_id (
        name,
        dealers!dealer_id (business_name)
      )
    `,
    )
    .eq('id', id)
    .single();
  if (error) throw toAppError(error);

  const row = data as Record<string, unknown>;
  const plan = row['subscription_plans'] as
    | {
        name?: string;
        code?: string;
        price_amount?: number;
        price_currency?: string;
        max_active_listings?: number | null;
      }
    | null;
  const showroom = row['showrooms'] as
    | { name?: string; dealers?: { business_name?: string } }
    | null;
  return {
    ...(row as Omit<
      Subscription,
      | 'plan_name'
      | 'plan_code'
      | 'plan_price_amount'
      | 'plan_price_currency'
      | 'plan_max_active_listings'
      | 'showroom_name'
      | 'dealer_business_name'
    >),
    plan_name: plan?.name ?? undefined,
    plan_code: plan?.code ?? undefined,
    plan_price_amount: plan?.price_amount ?? undefined,
    plan_price_currency: plan?.price_currency ?? undefined,
    plan_max_active_listings: plan?.max_active_listings ?? null,
    showroom_name: showroom?.name ?? undefined,
    dealer_business_name: showroom?.dealers?.business_name ?? undefined,
  };
}

export async function updateSubscriptionStatus(
  id: string,
  action: 'SUSPEND' | 'CANCEL' | 'REACTIVATE',
  reason?: string,
): Promise<Subscription> {
  const { data, error } = await (supabase as unknown as AdHocRpcClient).rpc(
    'admin_update_subscription_status',
    {
      p_id: id,
      p_action: action,
      p_reason: reason ?? null,
    },
  );
  if (error) throw toAppError(error);
  return data as unknown as Subscription;
}

export async function assignSubscriptionPlan(
  showroomId: string,
  planId: string,
): Promise<Subscription> {
  const { data, error } = await (supabase as unknown as AdHocRpcClient).rpc('admin_assign_plan', {
    p_showroom_id: showroomId,
    p_plan_id: planId,
  });
  if (error) throw toAppError(error);
  return data as unknown as Subscription;
}

export interface RecordPaymentInput {
  showroomId: string;
  subscriptionId: string | null;
  amount: number;
  currency: string;
  method: PaymentMethodEnum;
  externalReference?: string;
}

export async function recordPayment(input: RecordPaymentInput): Promise<Payment> {
  const { data, error } = await (supabase as unknown as AdHocRpcClient).rpc(
    'admin_record_payment',
    {
      p_showroom_id: input.showroomId,
      p_subscription_id: input.subscriptionId,
      p_amount: input.amount,
      p_currency: input.currency,
      p_method: input.method,
      p_external_reference: input.externalReference ?? null,
    },
  );
  if (error) throw toAppError(error);
  return data as unknown as Payment;
}

export async function getSubscriptionPayments(subscriptionId: string): Promise<Payment[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('subscription_id', subscriptionId)
    .order('created_at', { ascending: false });
  if (error) throw toAppError(error);
  return (data ?? []) as Payment[];
}

// ============================================================================
// Payments
// ============================================================================

export type PaymentStatusFilter = PaymentStatusEnum | 'all';
export type PaymentSortKey = 'newest' | 'oldest' | 'amount_asc' | 'amount_desc';

export interface PaymentListParams {
  search: string;
  status: PaymentStatusFilter;
  sort: PaymentSortKey;
  page: number;
  pageSize: number;
}

export interface PaymentListResult {
  rows: Payment[];
  totalCount: number;
}

export async function getPayments(params: PaymentListParams): Promise<PaymentListResult> {
  let query = supabase
    .from('payments')
    .select(
      `
      *,
      showrooms!showroom_id (
        name,
        dealers!dealer_id (business_name)
      ),
      subscriptions!subscription_id (
        subscription_plans!plan_id (name)
      )
    `,
      { count: 'exact' },
    );

  if (params.status !== 'all') {
    query = query.eq('status', params.status);
  }

  const sortColMap: Record<PaymentSortKey, { col: string; asc: boolean }> = {
    newest: { col: 'created_at', asc: false },
    oldest: { col: 'created_at', asc: true },
    amount_asc: { col: 'amount', asc: true },
    amount_desc: { col: 'amount', asc: false },
  };
  const { col, asc } = sortColMap[params.sort];
  query = query
    .order(col, { ascending: asc })
    .range(params.page * params.pageSize, (params.page + 1) * params.pageSize - 1);

  const { data, error, count } = await query;
  if (error) throw toAppError(error);

  const rows: Payment[] = (data ?? []).map((row: Record<string, unknown>) => {
    const showroom = row['showrooms'] as
      | { name?: string; dealers?: { business_name?: string } }
      | null;
    const subscription = row['subscriptions'] as
      | { subscription_plans?: { name?: string } }
      | null;
    return {
      ...(row as Omit<Payment, 'showroom_name' | 'dealer_business_name' | 'plan_name'>),
      showroom_name: showroom?.name ?? undefined,
      dealer_business_name: showroom?.dealers?.business_name ?? undefined,
      plan_name: subscription?.subscription_plans?.name ?? undefined,
    };
  });

  return { rows, totalCount: count ?? 0 };
}

export async function getPayment(id: string): Promise<Payment> {
  const { data, error } = await supabase
    .from('payments')
    .select(
      `
      *,
      showrooms!showroom_id (
        name,
        dealers!dealer_id (business_name)
      ),
      subscriptions!subscription_id (
        subscription_plans!plan_id (name)
      )
    `,
    )
    .eq('id', id)
    .single();
  if (error) throw toAppError(error);

  const row = data as Record<string, unknown>;
  const showroom = row['showrooms'] as
    | { name?: string; dealers?: { business_name?: string } }
    | null;
  const subscription = row['subscriptions'] as
    | { subscription_plans?: { name?: string } }
    | null;
  return {
    ...(row as Omit<Payment, 'showroom_name' | 'dealer_business_name' | 'plan_name'>),
    showroom_name: showroom?.name ?? undefined,
    dealer_business_name: showroom?.dealers?.business_name ?? undefined,
    plan_name: subscription?.subscription_plans?.name ?? undefined,
  };
}

// ============================================================================
// Invoices
// We treat payments as invoices for now (no separate invoices table in the DB).
// The Invoices page is a filtered view of payments with additional display fields.
// ============================================================================

export type InvoiceSortKey = 'newest' | 'oldest' | 'amount_asc' | 'amount_desc';

export interface InvoiceListParams {
  search: string;
  status: PaymentStatusFilter;
  sort: InvoiceSortKey;
  dateFrom?: string;
  dateTo?: string;
  page: number;
  pageSize: number;
}

export async function getInvoices(params: InvoiceListParams): Promise<PaymentListResult> {
  let query = supabase
    .from('payments')
    .select(
      `
      *,
      showrooms!showroom_id (
        name,
        dealers!dealer_id (business_name)
      ),
      subscriptions!subscription_id (
        subscription_plans!plan_id (name)
      )
    `,
      { count: 'exact' },
    );

  if (params.status !== 'all') {
    query = query.eq('status', params.status);
  }
  if (params.dateFrom) {
    query = query.gte('created_at', params.dateFrom);
  }
  if (params.dateTo) {
    query = query.lte('created_at', params.dateTo);
  }
  if (params.search.trim()) {
    const term = params.search.trim();
    const { data: showroomMatches } = await supabase
      .from('showrooms')
      .select('id')
      .ilike('name', `%${term}%`);
    const ids = (showroomMatches ?? []).map((s) => s.id);
    if (ids.length > 0) {
      query = query.in('showroom_id', ids);
    }
  }

  const sortColMap: Record<InvoiceSortKey, { col: string; asc: boolean }> = {
    newest: { col: 'created_at', asc: false },
    oldest: { col: 'created_at', asc: true },
    amount_asc: { col: 'amount', asc: true },
    amount_desc: { col: 'amount', asc: false },
  };
  const { col, asc } = sortColMap[params.sort];
  query = query
    .order(col, { ascending: asc })
    .range(params.page * params.pageSize, (params.page + 1) * params.pageSize - 1);

  const { data, error, count } = await query;
  if (error) throw toAppError(error);

  const rows: Payment[] = (data ?? []).map((row: Record<string, unknown>) => {
    const showroom = row['showrooms'] as
      | { name?: string; dealers?: { business_name?: string } }
      | null;
    const subscription = row['subscriptions'] as
      | { subscription_plans?: { name?: string } }
      | null;
    return {
      ...(row as Omit<Payment, 'showroom_name' | 'dealer_business_name' | 'plan_name'>),
      showroom_name: showroom?.name ?? undefined,
      dealer_business_name: showroom?.dealers?.business_name ?? undefined,
      plan_name: subscription?.subscription_plans?.name ?? undefined,
    };
  });

  return { rows, totalCount: count ?? 0 };
}
