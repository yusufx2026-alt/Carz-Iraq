-- ============================================================================
-- Carz Iraq — Admin Billing RPCs & RLS Policies
-- Prompt 33: Plans, Subscriptions, Payments, Invoices management
-- ============================================================================
-- All mutations are SECURITY DEFINER functions that independently re-check
-- the caller is authenticated and holds the SUPER_ADMIN role. Reads go
-- straight to the table under RLS policies below.

-- ----------------------------------------------------------------------------
-- RLS: subscription_plans (admin can read & mutate through RPCs)
-- ----------------------------------------------------------------------------
alter table public.subscription_plans enable row level security;

-- Everyone (including unauthenticated / mobile) can read active plans so the
-- dealer app can show plan options. Admin sees all rows (incl. inactive).
-- Re-declared here (already created by 20260816091000_rls_policies.sql) --
-- dropped first so re-running this migration chain is idempotent.
drop policy if exists "subscription_plans_select_all" on public.subscription_plans;
create policy "subscription_plans_select_all"
  on public.subscription_plans
  for select
  using (true);

-- No direct client insert/update/delete — all writes go through the RPCs.

-- ----------------------------------------------------------------------------
-- RLS: subscriptions (admin read-all; dealer owner reads own showroom's row)
-- ----------------------------------------------------------------------------
alter table public.subscriptions enable row level security;

create policy "subscriptions_select_admin"
  on public.subscriptions
  for select
  using (public.is_super_admin());

create policy "subscriptions_select_own_showroom"
  on public.subscriptions
  for select
  using (
    exists (
      select 1 from public.showrooms s
      join public.dealers d on d.id = s.dealer_id
      where s.id = subscriptions.showroom_id
        and d.owner_id = auth.uid()
    )
  );

-- No direct client mutations — use admin RPCs or trusted backend functions.

-- ----------------------------------------------------------------------------
-- RLS: payments (admin read-all; dealer owner reads own showroom's payments)
-- ----------------------------------------------------------------------------
alter table public.payments enable row level security;

create policy "payments_select_admin"
  on public.payments
  for select
  using (public.is_super_admin());

create policy "payments_select_own_showroom"
  on public.payments
  for select
  using (
    exists (
      select 1 from public.showrooms s
      join public.dealers d on d.id = s.dealer_id
      where s.id = payments.showroom_id
        and d.owner_id = auth.uid()
    )
  );

-- No client-facing insert/update (written by trusted webhook handler only).

-- ----------------------------------------------------------------------------
-- Helper: assert caller is SUPER_ADMIN (raises exception if not)
-- ----------------------------------------------------------------------------
create or replace function public.assert_super_admin()
  returns void
  language plpgsql
  security definer
  set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not public.is_super_admin() then
    raise exception 'Insufficient privilege — SUPER_ADMIN required'
      using errcode = '42501';
  end if;
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC: admin_create_plan
-- ----------------------------------------------------------------------------
create or replace function public.admin_create_plan(
  p_code              text,
  p_name              text,
  p_description       text default null,
  p_price_amount      numeric default 0,
  p_price_currency    public.currency_code default 'USD',
  p_billing_interval  text default 'MONTHLY',
  p_max_active_listings integer default null,
  p_max_branches      integer default null,
  p_max_staff         integer default null,
  p_is_active         boolean default true
)
  returns public.subscription_plans
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_plan public.subscription_plans;
begin
  perform public.assert_super_admin();

  if p_code is null or trim(p_code) = '' then
    raise exception 'Plan code is required' using errcode = '22000';
  end if;
  if p_name is null or trim(p_name) = '' then
    raise exception 'Plan name is required' using errcode = '22000';
  end if;
  if p_price_amount < 0 then
    raise exception 'Price must be non-negative' using errcode = '22000';
  end if;
  if p_billing_interval not in ('MONTHLY', 'YEARLY') then
    raise exception 'Billing interval must be MONTHLY or YEARLY' using errcode = '22000';
  end if;

  insert into public.subscription_plans (
    code, name, description, price_amount, price_currency,
    billing_interval, max_active_listings, max_branches, max_staff, is_active
  )
  values (
    upper(trim(p_code)), trim(p_name), p_description,
    p_price_amount, p_price_currency, p_billing_interval,
    p_max_active_listings, p_max_branches, p_max_staff, p_is_active
  )
  returning * into v_plan;

  -- Audit
  insert into public.admin_activity_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(), 'plan.created', 'subscription_plan', v_plan.id::text,
    jsonb_build_object('code', v_plan.code, 'name', v_plan.name, 'price_amount', v_plan.price_amount)
  );

  return v_plan;
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC: admin_update_plan
-- ----------------------------------------------------------------------------
create or replace function public.admin_update_plan(
  p_id                uuid,
  p_name              text default null,
  p_description       text default null,
  p_price_amount      numeric default null,
  p_price_currency    public.currency_code default null,
  p_billing_interval  text default null,
  p_max_active_listings integer default null,
  p_max_branches      integer default null,
  p_max_staff         integer default null,
  p_is_active         boolean default null
)
  returns public.subscription_plans
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_plan   public.subscription_plans;
  v_before jsonb;
begin
  perform public.assert_super_admin();

  select row_to_json(sp)::jsonb into v_before
  from public.subscription_plans sp
  where id = p_id;

  if v_before is null then
    raise exception 'Plan not found' using errcode = '22023';
  end if;

  update public.subscription_plans
  set
    name              = coalesce(p_name, name),
    description       = coalesce(p_description, description),
    price_amount      = coalesce(p_price_amount, price_amount),
    price_currency    = coalesce(p_price_currency, price_currency),
    billing_interval  = coalesce(p_billing_interval, billing_interval),
    max_active_listings = case when p_max_active_listings is distinct from null
                                then p_max_active_listings else max_active_listings end,
    max_branches      = case when p_max_branches is distinct from null
                              then p_max_branches else max_branches end,
    max_staff         = case when p_max_staff is distinct from null
                              then p_max_staff else max_staff end,
    is_active         = coalesce(p_is_active, is_active)
  where id = p_id
  returning * into v_plan;

  -- Audit
  insert into public.admin_activity_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(), 'plan.updated', 'subscription_plan', p_id::text,
    jsonb_build_object('before', v_before, 'after', row_to_json(v_plan)::jsonb)
  );

  return v_plan;
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC: admin_update_subscription_status
-- action: 'SUSPEND' | 'CANCEL' | 'REACTIVATE'
-- ----------------------------------------------------------------------------
create or replace function public.admin_update_subscription_status(
  p_id     uuid,
  p_action text,
  p_reason text default null
)
  returns public.subscriptions
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_sub    public.subscriptions;
  v_before jsonb;
  v_new_status public.subscription_status;
begin
  perform public.assert_super_admin();

  select row_to_json(s)::jsonb into v_before
  from public.subscriptions s
  where id = p_id;

  if v_before is null then
    raise exception 'Subscription not found' using errcode = '22023';
  end if;

  case upper(p_action)
    when 'SUSPEND'    then v_new_status := 'PAST_DUE';
    when 'CANCEL'     then v_new_status := 'CANCELED';
    when 'REACTIVATE' then v_new_status := 'ACTIVE';
    else raise exception 'Unknown action: %', p_action using errcode = '22000';
  end case;

  update public.subscriptions
  set
    status      = v_new_status,
    canceled_at = case when upper(p_action) = 'CANCEL' then now() else canceled_at end,
    updated_at  = now()
  where id = p_id
  returning * into v_sub;

  -- Audit
  insert into public.admin_activity_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(),
    'subscription.' || lower(p_action) || 'd',
    'subscription', p_id::text,
    jsonb_build_object(
      'before_status', v_before->>'status',
      'after_status', v_new_status,
      'reason', p_reason
    )
  );

  return v_sub;
end;
$$;

-- ----------------------------------------------------------------------------
-- Grants (anon/authenticated may call the SELECT-returning RPCs)
-- Mutations are gated internally by assert_super_admin()
-- ----------------------------------------------------------------------------
grant execute on function public.admin_create_plan to authenticated;
grant execute on function public.admin_update_plan to authenticated;
grant execute on function public.admin_update_subscription_status to authenticated;
grant execute on function public.assert_super_admin to authenticated;
