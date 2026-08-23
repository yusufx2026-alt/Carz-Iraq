-- ============================================================================
-- Carz Iraq — Complete the manual/admin-mediated subscription system
-- ============================================================================
-- Closes three real gaps found while auditing the admin + dealer billing UIs:
--   1. No RPC exists to change *which plan* a dealer is on (only status
--      toggling exists via admin_update_subscription_status).
--   2. `payments` has no INSERT policy for any role at all -- an admin who
--      manually collects a payment (bank transfer/ZainCash/cash, per this
--      app's confirmed "team contacts you" billing model) has no way to
--      record it today.
--   3. A dealer's "Request This Plan" button has nothing to call -- there is
--      no path for a plan-change request to ever reach an admin.
-- All three follow the exact SECURITY DEFINER + assert_super_admin() /
-- is_showroom_member() + admin_activity_log pattern already established in
-- 20260816092300_admin_billing_rpc.sql.

-- ----------------------------------------------------------------------------
-- New notification_type value for admin-facing plan-change requests.
-- ----------------------------------------------------------------------------
alter type public.notification_type add value if not exists 'SUBSCRIPTION_ALERT';

-- ----------------------------------------------------------------------------
-- RPC: admin_assign_plan
-- Assigns a showroom to a (possibly different) plan: updates its open
-- subscription's plan_id and resets the billing period, or creates a fresh
-- ACTIVE subscription if none exists yet.
-- ----------------------------------------------------------------------------
create or replace function public.admin_assign_plan(
  p_showroom_id uuid,
  p_plan_id     uuid
)
  returns public.subscriptions
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_sub    public.subscriptions;
  v_before jsonb;
  v_interval interval;
begin
  perform public.assert_super_admin();

  if not exists (select 1 from public.subscription_plans where id = p_plan_id) then
    raise exception 'Plan not found' using errcode = '22023';
  end if;
  if not exists (select 1 from public.showrooms where id = p_showroom_id) then
    raise exception 'Showroom not found' using errcode = '22023';
  end if;

  select case (select billing_interval from public.subscription_plans where id = p_plan_id)
    when 'YEARLY' then interval '1 year'
    else interval '1 month'
  end into v_interval;

  select row_to_json(s)::jsonb into v_before
  from public.subscriptions s
  where showroom_id = p_showroom_id and status in ('TRIALING', 'ACTIVE', 'PAST_DUE');

  if v_before is not null then
    update public.subscriptions
    set
      plan_id = p_plan_id,
      status = 'ACTIVE',
      current_period_start = now(),
      current_period_end = now() + v_interval,
      updated_at = now()
    where showroom_id = p_showroom_id and status in ('TRIALING', 'ACTIVE', 'PAST_DUE')
    returning * into v_sub;
  else
    insert into public.subscriptions (showroom_id, plan_id, status, current_period_start, current_period_end)
    values (p_showroom_id, p_plan_id, 'ACTIVE', now(), now() + v_interval)
    returning * into v_sub;
  end if;

  insert into public.admin_activity_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(), 'subscription.plan_assigned', 'subscription', v_sub.id::text,
    jsonb_build_object('before', v_before, 'after', row_to_json(v_sub)::jsonb, 'showroom_id', p_showroom_id)
  );

  return v_sub;
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC: admin_record_payment
-- The only way a `payments` row is ever created, matching the confirmed
-- manual-billing model (no payment gateway/webhook exists).
-- ----------------------------------------------------------------------------
create or replace function public.admin_record_payment(
  p_showroom_id       uuid,
  p_subscription_id   uuid default null,
  p_amount            numeric default 0,
  p_currency          public.currency_code default 'USD',
  p_method            public.payment_method default 'CASH',
  p_external_reference text default null
)
  returns public.payments
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_payment public.payments;
begin
  perform public.assert_super_admin();

  if not exists (select 1 from public.showrooms where id = p_showroom_id) then
    raise exception 'Showroom not found' using errcode = '22023';
  end if;
  if p_amount < 0 then
    raise exception 'Amount must be non-negative' using errcode = '22000';
  end if;

  insert into public.payments (
    subscription_id, showroom_id, amount, currency, method, status, external_reference, paid_at
  )
  values (
    p_subscription_id, p_showroom_id, p_amount, p_currency, p_method, 'SUCCEEDED', p_external_reference, now()
  )
  returning * into v_payment;

  insert into public.admin_activity_log (actor_id, action, entity_type, entity_id, metadata)
  values (
    auth.uid(), 'payment.recorded', 'payment', v_payment.id::text,
    jsonb_build_object('showroom_id', p_showroom_id, 'amount', p_amount, 'currency', p_currency, 'method', p_method)
  );

  return v_payment;
end;
$$;

-- ----------------------------------------------------------------------------
-- RPC: request_plan_change
-- Callable by a dealer (owner or active staff of the showroom). Notifies
-- every super admin so the request is actually visible somewhere -- the
-- dealer app cannot write to `subscriptions` directly (no client policy
-- exists for it, by design), so this is the only path a request can travel.
-- ----------------------------------------------------------------------------
create or replace function public.request_plan_change(
  p_showroom_id        uuid,
  p_requested_plan_id  uuid
)
  returns void
  language plpgsql
  security definer
  set search_path = public
as $$
declare
  v_plan_name  text;
  v_showroom_name text;
  v_admin      record;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '42501';
  end if;
  if not public.is_showroom_member(p_showroom_id) then
    raise exception 'Not a member of this showroom' using errcode = '42501';
  end if;

  select name into v_plan_name from public.subscription_plans where id = p_requested_plan_id;
  if v_plan_name is null then
    raise exception 'Plan not found' using errcode = '22023';
  end if;
  select name into v_showroom_name from public.showrooms where id = p_showroom_id;

  for v_admin in
    select id from public.profiles where role = 'SUPER_ADMIN'
  loop
    perform public.create_notification(
      v_admin.id,
      'SUBSCRIPTION_ALERT',
      'Plan change requested',
      coalesce(v_showroom_name, 'A showroom') || ' requested the ' || v_plan_name || ' plan.',
      jsonb_build_object(
        'showroom_id', p_showroom_id,
        'requested_plan_id', p_requested_plan_id,
        'requested_plan_name', v_plan_name
      )
    );
  end loop;
end;
$$;

-- ----------------------------------------------------------------------------
-- Grants
-- ----------------------------------------------------------------------------
grant execute on function public.admin_assign_plan to authenticated;
grant execute on function public.admin_record_payment to authenticated;
grant execute on function public.request_plan_change to authenticated;
