import type { CurrencyEnum } from '@/types/database.types';
import { toAppError } from '@/utils/errors';

import { supabase } from '@/lib/supabase';

export type SubscriptionPlan =
  import('@/types/database.types').Database['public']['Tables']['subscription_plans']['Row'];

export interface PlanInput {
  code: string;
  name: string;
  description: string | null;
  priceAmount: number;
  priceCurrency: CurrencyEnum;
  billingInterval: 'MONTHLY' | 'YEARLY';
  maxActiveListings: number | null;
  maxBranches: number | null;
  maxStaff: number | null;
  isActive: boolean;
}

function toRow(input: PlanInput) {
  return {
    code: input.code,
    name: input.name,
    description: input.description,
    price_amount: input.priceAmount,
    price_currency: input.priceCurrency,
    billing_interval: input.billingInterval,
    max_active_listings: input.maxActiveListings,
    max_branches: input.maxBranches,
    max_staff: input.maxStaff,
    is_active: input.isActive,
  };
}

/**
 * Full CRUD is plain client insert/update/select through
 * subscription_plans_super_admin_write (is_super_admin()-gated) -- there is
 * no separate "admin API" here, same as every other module. The database
 * itself writes the audit trail (subscription_plans_audit_created/_updated,
 * see 20260816092800_subscription_plan_audit.sql) so it can never be skipped
 * by a client that forgets to call it.
 */
export async function getPlans(): Promise<SubscriptionPlan[]> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .select('*')
    .order('price_amount', { ascending: true });
  if (error) throw toAppError(error);
  return data ?? [];
}

export async function getPlan(planId: string): Promise<SubscriptionPlan> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('id', planId)
    .single();
  if (error) throw toAppError(error);
  return data;
}

export async function createPlan(input: PlanInput): Promise<SubscriptionPlan> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .insert(toRow(input))
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}

export async function updatePlan(planId: string, input: PlanInput): Promise<SubscriptionPlan> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .update(toRow(input))
    .eq('id', planId)
    .select('*')
    .single();
  if (error) throw toAppError(error);
  return data;
}
