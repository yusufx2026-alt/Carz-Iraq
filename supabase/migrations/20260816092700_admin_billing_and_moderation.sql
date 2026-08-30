-- ============================================================================
-- Carz Iraq — Super Admin billing management & scoped messaging moderation
-- (Prompt 33)
-- ============================================================================
-- Plans/Subscriptions/Payments read access is already fully open to an admin
-- by existing RLS (subscription_plans/subscriptions/payments, §6) -- the
-- genuinely new pieces here are: (1) a real state machine for admin-driven
-- subscription status changes, since subscriptions_admin_write today lets an
-- admin set any status combination with no sanity check at all; (2) the one
-- controlled, audited, human-in-the-loop path payments has zero write access
-- for otherwise (payment_method already includes CASH/BANK_TRANSFER/
-- ZAIN_CASH/QI_CARD -- methods that plausibly need manual confirmation, not
-- just gateway-webhook methods); (3) narrowing messages/conversations RLS so
-- an audited RPC becomes the *only* admin path to message content, replacing
-- a blanket is_admin() read that exists today; (4) revenue analytics,
-- explicitly out of scope when the original analytics migration shipped
-- ("no payment-processing tables to report on yet").
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. subscriptions: a SUSPENDED status + a real, closed transition graph.
--    Closed (no admin-bypass clause) rather than mirroring
--    validate_appointment_status_transition()'s bypass logic: RLS
--    (subscriptions_admin_write, is_admin()-only) already means every caller
--    reaching this trigger is already an admin, the same situation
--    validate_report_status_transition() is in -- there is no non-admin
--    caller to bypass around, so this mirrors that trigger's shape instead.
-- ----------------------------------------------------------------------------
alter type public.subscription_status add value if not exists 'SUSPENDED';

create or replace function public.validate_subscription_status_transition()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  transition_allowed boolean;
begin
  if new.status = old.status then
    return new;
  end if;

  -- The three PAST_DUE edges below are unreachable today by any caller,
  -- including a trusted direct-db context (this trigger has no bypass
  -- clause) -- nothing in this environment ever writes PAST_DUE (no payment
  -- gateway/webhook exists, §17 of docs/ARCHITECTURE.md), so nothing is ever
  -- FROM that state. Kept anyway, the same honest-gap treatment EXPIRED
  -- already gets elsewhere in this schema: the graph is already correct for
  -- the moment something starts writing PAST_DUE, not dead code to prune.
  transition_allowed := (old.status, new.status) in (
    ('TRIALING', 'SUSPENDED'),
    ('ACTIVE', 'SUSPENDED'),
    ('PAST_DUE', 'SUSPENDED'),
    ('TRIALING', 'CANCELED'),
    ('ACTIVE', 'CANCELED'),
    ('PAST_DUE', 'CANCELED'),
    ('SUSPENDED', 'CANCELED'),
    ('SUSPENDED', 'ACTIVE'),
    ('PAST_DUE', 'ACTIVE')
  );

  if not transition_allowed then
    raise exception 'Invalid subscription status transition: % -> %', old.status, new.status;
  end if;

  if new.status = 'CANCELED' and new.canceled_at is null then
    new.canceled_at := now();
  end if;

  return new;
end;
$$;

create trigger subscriptions_validate_status_transition
  before update of status on public.subscriptions
  for each row execute function public.validate_subscription_status_transition();

create or replace function public.audit_subscription_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status <> old.status then
    perform public.write_audit_log(
      'subscription.status_changed', 'subscription', new.id,
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;
  return new;
end;
$$;

create trigger subscriptions_audit_status_change
  after update of status on public.subscriptions
  for each row execute function public.audit_subscription_status_change();

-- ----------------------------------------------------------------------------
-- 2. verify_payment(): the one narrow, audited, human-in-the-loop write path
--    payments has -- SUPER_ADMIN-only, a deliberate tightening vs.
--    subscriptions' plain is_admin(), since this is the one place a
--    financial outcome gets recorded without gateway proof behind it.
-- ----------------------------------------------------------------------------
create or replace function public.verify_payment(
  p_payment_id uuid,
  p_decision text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  current_status public.payment_status;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may verify a payment.';
  end if;

  if p_decision not in ('SUCCEEDED', 'FAILED', 'REFUNDED') then
    raise exception 'Invalid payment decision: %', p_decision;
  end if;

  select status into current_status from public.payments where id = p_payment_id;
  if not found then
    raise exception 'Payment not found.';
  end if;

  if p_decision in ('SUCCEEDED', 'FAILED') and current_status <> 'PENDING' then
    raise exception 'Only a pending payment can be marked % (current status: %).', p_decision, current_status;
  end if;
  if p_decision = 'REFUNDED' and current_status <> 'SUCCEEDED' then
    raise exception 'Only a successful payment can be refunded (current status: %).', current_status;
  end if;

  update public.payments
  set status = p_decision::public.payment_status,
      paid_at = case when p_decision = 'SUCCEEDED' then now() else paid_at end
  where id = p_payment_id;

  -- Deliberately does not touch subscriptions.status -- reconciling a
  -- showroom's subscription after a manual payment is a separate, deliberate
  -- admin action via the Subscriptions screen, not an automatic side effect
  -- of confirming a payment happened.
  perform public.write_audit_log(
    case when p_decision = 'REFUNDED' then 'payment.refunded' else 'payment.verified' end,
    'payment', p_payment_id,
    jsonb_build_object('from', current_status, 'to', p_decision, 'note', p_note)
  );
end;
$$;

grant execute on function public.verify_payment(uuid, text, text) to authenticated;

-- ----------------------------------------------------------------------------
-- 3. Scoped, always-audited admin access to a reported message's
--    conversation -- and the RLS narrowing that makes this the *only* path
--    to message content, replacing today's blanket is_admin() read.
--
--    conversations_select is deliberately left untouched: users.service.ts
--    (admin/src) relies on it for a count-only head query on
--    UserDetailsPage, which never exposes a message body, only existence.
-- ----------------------------------------------------------------------------
drop policy "messages_select" on public.messages;
create policy "messages_select"
  on public.messages for select
  to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (c.customer_id = auth.uid() or public.is_showroom_member(c.showroom_id))
    )
  );

drop policy "conversations_update" on public.conversations;
create policy "conversations_update"
  on public.conversations for update
  to authenticated
  using (customer_id = auth.uid() or public.is_showroom_member(showroom_id))
  with check (customer_id = auth.uid() or public.is_showroom_member(showroom_id));

create or replace function public.get_conversation_for_report(p_report_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_target_type public.report_target_type;
  v_target_id uuid;
  v_conversation_id uuid;
  v_result jsonb;
begin
  if not public.is_admin() then
    raise exception 'Only an admin may view a reported conversation.';
  end if;

  select target_type, target_id into v_target_type, v_target_id
  from public.reports where id = p_report_id;
  if not found then
    raise exception 'Report not found.';
  end if;

  -- Always audit the attempt, whether or not it resolves to a conversation --
  -- the point is a provable, unconditional record of every investigation
  -- lookup, not just successful ones.
  perform public.write_audit_log(
    'report.conversation_viewed', 'report', p_report_id,
    jsonb_build_object('target_type', v_target_type)
  );

  if v_target_type <> 'MESSAGE' then
    return null;
  end if;

  select conversation_id into v_conversation_id from public.messages where id = v_target_id;
  if not found then
    return null;
  end if;

  select jsonb_build_object(
    'conversation_id', v_conversation_id,
    'flagged_message_id', v_target_id,
    'messages', coalesce(jsonb_agg(jsonb_build_object(
      'id', m.id,
      'sender_id', m.sender_id,
      'sender_name', p.full_name,
      'message_type', m.message_type,
      'body', m.body,
      'attachment_url', m.attachment_url,
      'deleted_at', m.deleted_at,
      'created_at', m.created_at
    ) order by m.created_at), '[]'::jsonb)
  )
  into v_result
  from public.messages m
  join public.profiles p on p.id = m.sender_id
  where m.conversation_id = v_conversation_id;

  return v_result;
end;
$$;

grant execute on function public.get_conversation_for_report(uuid) to authenticated;

-- ----------------------------------------------------------------------------
-- 4. Revenue analytics -- explicitly out of scope when
--    20260816092100_admin_analytics.sql shipped ("no payment-processing
--    tables to report on yet"); real now that payments/subscription_plans
--    hold real (if currently empty) data. Same conventions as the nine
--    existing analytics_*_stats() functions: zero-filled series, currencies
--    never mixed in one sum (IQD and USD are tracked separately throughout
--    this schema, §14/§43 of the original analytics brief).
-- ----------------------------------------------------------------------------
create or replace function public.analytics_revenue_stats(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  return jsonb_build_object(
    'total_revenue', (
      select coalesce(jsonb_object_agg(currency, total), '{}'::jsonb)
      from (
        select currency::text as currency, sum(amount) as total
        from public.payments
        where status = 'SUCCEEDED' and created_at >= date_from and created_at < date_to
        group by 1
      ) r
    ),
    'revenue_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'day', d.day, 'usd', coalesce(u.total, 0), 'iqd', coalesce(i.total, 0)
      ) order by d.day), '[]'::jsonb)
      from generate_series(
        date_trunc('day', date_from at time zone 'Asia/Baghdad'),
        date_trunc('day', date_to at time zone 'Asia/Baghdad'),
        interval '1 day'
      ) as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, sum(amount) as total
        from public.payments
        where status = 'SUCCEEDED' and currency = 'USD'
          and created_at >= date_from and created_at < date_to
        group by 1
      ) u on u.day = d.day
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, sum(amount) as total
        from public.payments
        where status = 'SUCCEEDED' and currency = 'IQD'
          and created_at >= date_from and created_at < date_to
        group by 1
      ) i on i.day = d.day
    ),
    'revenue_by_plan', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'plan_id', sp.id, 'plan_name', sp.name, 'usd', coalesce(x.usd, 0), 'iqd', coalesce(x.iqd, 0)
      ) order by sp.price_amount), '[]'::jsonb)
      from public.subscription_plans sp
      left join (
        select s.plan_id,
          sum(p.amount) filter (where p.currency = 'USD') as usd,
          sum(p.amount) filter (where p.currency = 'IQD') as iqd
        from public.payments p
        join public.subscriptions s on s.id = p.subscription_id
        where p.status = 'SUCCEEDED' and p.created_at >= date_from and p.created_at < date_to
        group by 1
      ) x on x.plan_id = sp.id
      where coalesce(x.usd, 0) > 0 or coalesce(x.iqd, 0) > 0
    ),
    'payment_counts', (
      select coalesce(jsonb_object_agg(e.value, coalesce(c.cnt, 0)), '{}'::jsonb)
      from unnest(enum_range(null::public.payment_status)::text[]) as e(value)
      left join (
        select status::text as value, count(*) as cnt from public.payments
        where created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.value = e.value
    )
  );
end;
$$;

grant execute on function public.analytics_revenue_stats(timestamptz, timestamptz) to authenticated;
