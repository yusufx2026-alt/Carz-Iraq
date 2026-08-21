-- ============================================================================
-- Carz Iraq — Dealer app subscription provisioning, plan limits & staff
-- invite lookup (Prompt 32 Phase A)
-- ============================================================================
-- Everything the Dealer App needs for vehicle CRUD, appointment actions, and
-- showroom/branch edits is already RLS-permitted today (docs/DATABASE.md
-- §6) -- this migration is the genuinely new piece: subscriptions/payments
-- are deliberately admin/service-role-only by RLS (no payment gateway
-- exists, §17 of docs/ARCHITECTURE.md), so a showroom's first subscription
-- has to be provisioned server-side, and "the mobile UI shows a limit" is
-- not a real limit until something enforces it against the same data a
-- client could otherwise just not check.
--
-- Two existing canonical triggers are extended in place (a third revision
-- of validate_car_status_transition(), a second of
-- prevent_role_self_escalation()) rather than duplicated, following the
-- exact precedent 20260816092200_platform_settings.sql set for layering a
-- new rule onto an existing one: every prior rule, admin bypass, and side
-- effect is preserved unchanged.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Provision a FREE subscription the moment a showroom is first approved.
--    New standalone trigger (a new concern -- billing provisioning is not an
--    extension of any existing showrooms trigger's own responsibility).
--    SECURITY DEFINER because subscriptions INSERT is admin-only by RLS
--    (§6) -- this is the same "trusted server context" exception
--    handle_new_user() uses for provisioning a profile.
-- ----------------------------------------------------------------------------
create or replace function public.provision_default_subscription()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status = 'APPROVED' and old.status is distinct from 'APPROVED' then
    -- Idempotent against a suspend/restore/re-approve cycle: never create a
    -- second open subscription (the partial unique index would reject it
    -- anyway, but checking first avoids relying on that as the guard).
    if not exists (
      select 1 from public.subscriptions
      where showroom_id = new.id and status in ('TRIALING', 'ACTIVE', 'PAST_DUE')
    ) then
      insert into public.subscriptions
        (showroom_id, plan_id, status, current_period_start, current_period_end)
      select new.id, sp.id, 'ACTIVE', now(), now() + interval '1 month'
      from public.subscription_plans sp
      where sp.code = 'FREE';
    end if;
  end if;
  return new;
end;
$$;

create trigger showrooms_provision_default_subscription
  after update of status on public.showrooms
  for each row execute function public.provision_default_subscription();

-- ----------------------------------------------------------------------------
-- 2. Listing limit -- folded into the existing validate_car_status_transition
--    (third revision; car_suspension.sql then platform_settings.sql already
--    extended it in place twice). Same DRAFT -> PENDING_REVIEW branch
--    platform_settings.sql added for marketplace.enabled -- "can this
--    listing be submitted" is that branch's own responsibility already.
-- ----------------------------------------------------------------------------
create or replace function public.validate_car_status_transition()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_is_admin boolean;
  transition_allowed boolean;
  listing_limit integer;
  listing_count integer;
begin
  if new.status = old.status then
    return new;
  end if;

  select auth.uid() is null or exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  ) into caller_is_admin;

  transition_allowed := (old.status, new.status) in (
    ('DRAFT', 'PENDING_REVIEW'),
    ('DRAFT', 'ARCHIVED'),
    ('PENDING_REVIEW', 'APPROVED'),
    ('PENDING_REVIEW', 'REJECTED'),
    ('PENDING_REVIEW', 'DRAFT'),
    ('APPROVED', 'PUBLISHED'),
    ('APPROVED', 'ARCHIVED'),
    ('REJECTED', 'DRAFT'),
    ('PUBLISHED', 'RESERVED'),
    ('PUBLISHED', 'SOLD'),
    ('PUBLISHED', 'ARCHIVED'),
    ('PUBLISHED', 'SUSPENDED'),
    ('RESERVED', 'PUBLISHED'),
    ('RESERVED', 'SOLD'),
    ('RESERVED', 'ARCHIVED'),
    ('RESERVED', 'SUSPENDED'),
    ('SUSPENDED', 'PUBLISHED'),
    ('SOLD', 'ARCHIVED'),
    ('ARCHIVED', 'DRAFT')
  );

  if not transition_allowed and not caller_is_admin then
    raise exception 'Invalid listing status transition: % -> %', old.status, new.status;
  end if;

  -- Prompt 25: submitting a listing for review is new marketplace activity,
  -- gated the same way as creating a car request or booking an appointment.
  if old.status = 'DRAFT' and new.status = 'PENDING_REVIEW' and not caller_is_admin then
    if not public.is_marketplace_open() then
      raise exception 'The marketplace is temporarily unavailable. Please try again later.';
    end if;
    if not public.get_setting_bool('marketplace.vehicle_listings_enabled', true) then
      raise exception 'New vehicle listings are currently disabled on this platform.';
    end if;

    -- Prompt 32: subscription plan listing cap. "Active" means already
    -- consuming a marketplace slot (in the review pipeline or live) --
    -- SOLD/SUSPENDED/ARCHIVED/REJECTED/DRAFT deliberately don't count, so a
    -- completed sale or an admin-pulled listing never permanently eats a
    -- dealer's quota. No open subscription yet (showroom approved but not
    -- provisioned in the same instant, an unlikely but possible race) falls
    -- back to the FREE plan's own limit rather than treating "no
    -- subscription" as unlimited.
    select sp.max_active_listings into listing_limit
    from public.subscriptions sub
    join public.subscription_plans sp on sp.id = sub.plan_id
    where sub.showroom_id = new.showroom_id and sub.status in ('TRIALING', 'ACTIVE', 'PAST_DUE')
    limit 1;
    if not found then
      select max_active_listings into listing_limit
      from public.subscription_plans where code = 'FREE';
    end if;
    if listing_limit is not null then
      select count(*) into listing_count
      from public.cars
      where showroom_id = new.showroom_id
        and id <> new.id
        and status in ('PENDING_REVIEW', 'APPROVED', 'PUBLISHED', 'RESERVED');
      if listing_count >= listing_limit then
        raise exception 'SUBSCRIPTION_LIMIT: Your plan allows at most % active listing(s). Upgrade to add more.', listing_limit;
      end if;
    end if;
  end if;

  if old.status = 'PENDING_REVIEW' and new.status in ('APPROVED', 'REJECTED') and not caller_is_admin
     and public.get_setting_bool('vehicles.listings_require_approval', true) then
    raise exception 'Only an admin can approve or reject a listing.';
  end if;

  if (new.status = 'SUSPENDED' or old.status = 'SUSPENDED') and not caller_is_admin then
    raise exception 'Only an admin can suspend or restore a listing.';
  end if;

  if new.status = 'PUBLISHED' and old.status = 'APPROVED' then
    new.published_at := now();
  end if;

  if new.status = 'SOLD' then
    new.sold_at := now();
  end if;

  if new.status in ('APPROVED', 'REJECTED') then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  elsif new.status = 'SUSPENDED' then
    null;
  else
    new.rejection_reason := null;
  end if;

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Branch limit -- new BEFORE INSERT trigger, same shape as
--    enforce_vehicle_image_limit() (platform_settings.sql).
-- ----------------------------------------------------------------------------
create or replace function public.enforce_branch_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_is_admin boolean;
  plan_limit integer;
  current_count integer;
begin
  select auth.uid() is null or exists (
    select 1 from public.profiles where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  ) into caller_is_admin;
  if caller_is_admin then
    return new;
  end if;

  select sp.max_branches into plan_limit
  from public.subscriptions sub
  join public.subscription_plans sp on sp.id = sub.plan_id
  where sub.showroom_id = new.showroom_id and sub.status in ('TRIALING', 'ACTIVE', 'PAST_DUE')
  limit 1;
  if not found then
    -- The showroom's very first branch is created during onboarding, before
    -- approval/provisioning -- fall back to the FREE plan's own limit.
    select max_branches into plan_limit from public.subscription_plans where code = 'FREE';
  end if;

  if plan_limit is not null then
    select count(*) into current_count
    from public.showroom_branches where showroom_id = new.showroom_id;
    if current_count >= plan_limit then
      raise exception 'SUBSCRIPTION_LIMIT: Your plan allows at most % branch(es). Upgrade to add more.', plan_limit;
    end if;
  end if;

  return new;
end;
$$;

create trigger showroom_branches_enforce_limit
  before insert on public.showroom_branches
  for each row execute function public.enforce_branch_limit();

-- ----------------------------------------------------------------------------
-- 4. Staff limit -- new BEFORE INSERT trigger, same shape.
-- ----------------------------------------------------------------------------
create or replace function public.enforce_staff_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_is_admin boolean;
  plan_limit integer;
  current_count integer;
begin
  select auth.uid() is null or exists (
    select 1 from public.profiles where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  ) into caller_is_admin;
  if caller_is_admin then
    return new;
  end if;

  select sp.max_staff into plan_limit
  from public.subscriptions sub
  join public.subscription_plans sp on sp.id = sub.plan_id
  where sub.showroom_id = new.showroom_id and sub.status in ('TRIALING', 'ACTIVE', 'PAST_DUE')
  limit 1;
  if not found then
    select max_staff into plan_limit from public.subscription_plans where code = 'FREE';
  end if;

  if plan_limit is not null then
    select count(*) into current_count
    from public.showroom_staff
    where showroom_id = new.showroom_id and status in ('INVITED', 'ACTIVE');
    if current_count >= plan_limit then
      raise exception 'SUBSCRIPTION_LIMIT: Your plan allows at most % staff member(s). Upgrade to add more.', plan_limit;
    end if;
  end if;

  return new;
end;
$$;

create trigger showroom_staff_enforce_limit
  before insert on public.showroom_staff
  for each row execute function public.enforce_staff_limit();

-- ----------------------------------------------------------------------------
-- 5. Staff invite lookup -- profiles_select (§6) does not blanket-expose a
--    CUSTOMER profile to a dealer, so "invite by email" needs one narrow
--    SECURITY DEFINER lookup. Returns at most the fields a manager needs to
--    decide whether to invite -- never the full profile row.
-- ----------------------------------------------------------------------------
create or replace function public.find_profile_for_staff_invite(p_email text)
returns table (id uuid, full_name text, role public.user_role)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if not exists (
    select 1 from public.profiles
    where profiles.id = auth.uid() and profiles.role in ('DEALER_OWNER', 'DEALER_STAFF')
  ) then
    raise exception 'Only a dealer may look up a profile to invite.';
  end if;

  return query
    select p.id, p.full_name, p.role
    from public.profiles p
    where lower(p.email) = lower(p_email)
      and p.role not in ('ADMIN', 'SUPER_ADMIN')
    limit 1;
end;
$$;

grant execute on function public.find_profile_for_staff_invite(text) to authenticated;

-- ----------------------------------------------------------------------------
-- 6. Accepting a staff invite flips the invited profile's own role
--    CUSTOMER -> DEALER_STAFF -- the one legitimate client-driven
--    self-promotion in this schema. showroom_staff UPDATE RLS already lets
--    the invitee flip their own row INVITED -> ACTIVE (§6, "Self"), and
--    profiles UPDATE RLS already lets them update their own row -- the only
--    thing blocking this today is prevent_role_self_escalation(), extended
--    here (second revision) with one narrow, unforgeable exception: it only
--    fires once a real ACTIVE showroom_staff row already names this exact
--    profile (the client flips that row first, then this one -- see
--    subscriptions.service.ts's acceptStaffInvite()), never from a bare
--    self-asserted claim. Every other role transition this trigger already
--    blocked (including the admin bypass) is unchanged.
-- ----------------------------------------------------------------------------
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role <> old.role and auth.uid() is not null then
    if not exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
    ) then
      if not (
        old.role = 'CUSTOMER' and new.role = 'DEALER_STAFF' and exists (
          select 1 from public.showroom_staff
          where profile_id = auth.uid() and status = 'ACTIVE'
        )
      ) then
        raise exception 'Only an admin can change a user role.';
      end if;
    end if;
  end if;
  return new;
end;
$$;
