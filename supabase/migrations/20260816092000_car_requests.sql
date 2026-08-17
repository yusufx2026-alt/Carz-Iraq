-- ============================================================================
-- Carz Iraq — Customer Car Request & Dealer Response System (Prompt 23)
-- ============================================================================
-- A customer describes a car they want; the platform deterministically finds
-- verified showrooms with matching published inventory, notifies them, and a
-- dealer can respond with one of their own vehicles. Three new tables:
--
--   - car_requests           the customer's stated requirements + lifecycle
--   - car_request_matches    which showrooms were matched to which request --
--                             persisted, not just an ephemeral notification
--                             fan-out, because RLS needs a real join target
--                             to answer "may this dealer read/respond to this
--                             request" (§49: matching must not rely on
--                             client-side filtering, and a malicious client
--                             must not be able to subscribe to every request)
--   - car_request_responses  a dealer's offer of one specific vehicle
--
-- Design decisions worth calling out:
--
--   - Matching (§14/§15) is a single deterministic, server-side, set-based
--     query run once at insert time -- no AI, no background job. §14's own
--     match-basis list is narrower than the full set of optional request
--     fields (brand, model, price range, year range, city/governorate only)
--     -- condition/body_type/fuel_type/transmission/color/mileage are
--     captured for the dealer to read (§21) but are not automated-matching
--     filters, per §15's own worked example. "City" reuses the existing
--     iraq_governorate vocabulary already used by showroom_branches rather
--     than inventing a duplicate free-text city column (§4's "do not create
--     duplicate ... databases").
--   - "Verified"/"Active" (§14) map onto this schema's real vocabulary as
--     showrooms.status = 'APPROVED' and dealers.verification_status =
--     'APPROVED' -- there is no literal ACTIVE/VERIFIED value on either
--     enum; APPROVED is the existing "good standing" state everywhere else
--     in this schema.
--   - Notification fan-out is deduplicated per showroom (§55: one
--     notification per matched showroom, not one per matching vehicle),
--     using the same two-insert (staff + owner) shape as
--     notify_on_new_message().
--   - car_request_responses.status: SENT and WITHDRAWN are fully wired
--     (§45 explicitly requires withdrawal). VIEWED is customer-triggered on
--     open, matching notifications.is_read's own client-driven-update
--     pattern. ACCEPTED/DECLINED exist in the enum as architecture-ready
--     values with no transition wired to them this phase -- the spec's own
--     customer-facing response-card mockup (§29) only ever shows
--     [View Vehicle]/[Contact Dealer], never an Accept/Decline action, so
--     inventing one would be unrequested behavior. Same precedent as
--     notification_type.APPOINTMENT_CONFLICT in 20260816091900.
--   - Expiration (§34) has no scheduled job in this environment (same
--     documented gap as system_notifications.scheduled_at). Instead
--     expire_due_car_requests() is a single set-based sweep, callable by
--     any authenticated client, run opportunistically by the mobile app
--     right before it lists "My Requests"/the dealer request center --
--     never a per-row loop, never trusted to run on a schedule that doesn't
--     exist here.
--   - The "active requests per customer" abuse limit (§35) is a single
--     named constant inside enforce_car_request_limit() -- one real,
--     server-side enforcement point, not a client-side-only check, and not
--     yet a runtime-configurable table since nothing else needs a second
--     configurable number today (subscription_plans is the precedent for
--     "when a real config table is warranted").
--   - Duplicate REQUEST prevention (§36) is deliberately NOT a database
--     constraint here (unlike reports_no_duplicate_open_idx): the spec's
--     own UX explicitly allows "Create Anyway", so it is a soft, advisory,
--     client-side check. Duplicate RESPONSE prevention (§37) IS a database
--     constraint (a partial unique index), since the spec explicitly asks
--     for one there and offers no "anyway" override.
--   - Customer/dealer privacy (§38/§39) needs no new code at all: a matched
--     dealer only ever receives car_requests.customer_id, a bare uuid.
--     Resolving it to a name/phone/email is already blocked by the existing
--     profiles_select policy (a customer's profile is only visible to a
--     showroom sharing a conversation or appointment with them) until the
--     customer actually starts a conversation via Contact Dealer -- the
--     privacy boundary falls out of composing existing RLS correctly.
-- ============================================================================

create type public.car_request_status as enum (
  'OPEN',
  'MATCHING',
  'RESPONSES_AVAILABLE',
  'CLOSED',
  'EXPIRED',
  'CANCELLED'
);

create type public.car_request_response_status as enum (
  'SENT',
  'VIEWED',
  'ACCEPTED',
  'DECLINED',
  'WITHDRAWN'
);

alter type public.notification_type add value if not exists 'NEW_CAR_REQUEST';
alter type public.notification_type add value if not exists 'NEW_CAR_REQUEST_RESPONSE';
alter type public.notification_type add value if not exists 'CAR_REQUEST_STATUS';

-- ----------------------------------------------------------------------------
-- car_requests
-- ----------------------------------------------------------------------------

create table public.car_requests (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  brand_id uuid not null references public.brands (id),
  model_id uuid not null references public.models (id),
  min_year integer check (min_year between 1980 and 2100),
  max_year integer check (max_year between 1980 and 2100),
  min_price numeric(14, 2) check (min_price >= 0),
  max_price numeric(14, 2) check (max_price >= 0),
  currency public.currency_code not null default 'IQD',
  condition public.condition_type,
  body_type public.body_type,
  fuel_type public.fuel_type,
  transmission public.transmission_type,
  exterior_color text,
  min_mileage integer check (min_mileage >= 0),
  max_mileage integer check (max_mileage >= 0),
  governorate public.iraq_governorate,
  description text,
  status public.car_request_status not null default 'OPEN',
  response_count integer not null default 0 check (response_count >= 0),
  expires_at timestamptz not null default (now() + interval '30 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint car_requests_year_range check (min_year is null or max_year is null or min_year <= max_year),
  constraint car_requests_price_range check (min_price is null or max_price is null or min_price <= max_price),
  constraint car_requests_mileage_range check (min_mileage is null or max_mileage is null or min_mileage <= max_mileage),
  constraint car_requests_description_length check (description is null or char_length(description) <= 1000)
);

comment on table public.car_requests is
  'A customer''s stated vehicle requirements. Matched server-side (run_car_request_matching) against published inventory at showrooms in good standing; see the migration header for exactly which fields participate in matching vs. are display-only for the dealer.';
comment on column public.car_requests.governorate is
  'Reuses the existing iraq_governorate vocabulary as "city" -- see showroom_branches.governorate. Null means nationwide (no city filter).';

create index car_requests_customer_id_idx on public.car_requests (customer_id);
create index car_requests_status_idx on public.car_requests (status);
create index car_requests_brand_model_idx on public.car_requests (brand_id, model_id);
create index car_requests_governorate_idx on public.car_requests (governorate);
create index car_requests_created_at_idx on public.car_requests (created_at desc);
create index car_requests_expires_at_idx on public.car_requests (expires_at)
  where status in ('OPEN', 'MATCHING', 'RESPONSES_AVAILABLE');

-- ----------------------------------------------------------------------------
-- car_request_matches -- persisted matching result, the RLS join target for
-- "may this dealer read/respond to this request" (§49). Not spec-named;
-- written and read only by SECURITY DEFINER functions below, never directly
-- by a client insert/update/delete.
-- ----------------------------------------------------------------------------

create table public.car_request_matches (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.car_requests (id) on delete cascade,
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  matched_at timestamptz not null default now(),
  unique (request_id, showroom_id)
);

comment on table public.car_request_matches is
  'Server-computed result of run_car_request_matching(): which showrooms qualified for which request. The authorization boundary for dealer-side SELECT/INSERT on car_requests/car_request_responses -- never writable by a client directly.';

create index car_request_matches_request_id_idx on public.car_request_matches (request_id);
create index car_request_matches_showroom_id_idx on public.car_request_matches (showroom_id);

alter table public.car_request_matches enable row level security;

create policy "car_request_matches_select"
  on public.car_request_matches for select
  to authenticated
  using (public.is_showroom_member(showroom_id) or public.is_admin());

-- No insert/update/delete policy for any client role -- written exclusively
-- by run_car_request_matching() (SECURITY DEFINER), the same "server-side
-- only" pattern as notifications.

-- ----------------------------------------------------------------------------
-- car_requests RLS (after car_request_matches so the select policy below can
-- reference it)
-- ----------------------------------------------------------------------------

alter table public.car_requests enable row level security;

create policy "car_requests_select"
  on public.car_requests for select
  to authenticated
  using (
    customer_id = auth.uid()
    or public.is_admin()
    or exists (
      select 1 from public.car_request_matches m
      where m.request_id = car_requests.id and public.is_showroom_member(m.showroom_id)
    )
  );

create policy "car_requests_insert"
  on public.car_requests for insert
  to authenticated
  with check (customer_id = auth.uid());

create policy "car_requests_update"
  on public.car_requests for update
  to authenticated
  using (customer_id = auth.uid() or public.is_admin())
  with check (customer_id = auth.uid() or public.is_admin());

-- No delete policy for any role -- requests are never hard-deleted (§34/§65
-- "do not delete"), only moved to a terminal status.

-- ----------------------------------------------------------------------------
-- Abuse limit (§35): a single, centrally-defined, server-enforced cap on how
-- many requests a customer may have active at once. Kept as a named constant
-- inside the function (not a client-side constant, not yet a config table --
-- see migration header) so there is exactly one place this number lives.
-- ----------------------------------------------------------------------------

create or replace function public.enforce_car_request_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  max_active_requests constant integer := 5;
  active_count integer;
begin
  select count(*) into active_count
  from public.car_requests
  where customer_id = new.customer_id
    and status in ('OPEN', 'MATCHING', 'RESPONSES_AVAILABLE');

  if active_count >= max_active_requests then
    raise exception 'You can have at most % active car requests at a time.', max_active_requests;
  end if;

  return new;
end;
$$;

create trigger car_requests_enforce_limit
  before insert on public.car_requests
  for each row execute function public.enforce_car_request_limit();

create trigger car_requests_set_updated_at
  before update on public.car_requests
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Matching engine (§14/§15/§54): one set-based query, run once, server-side.
-- Eligibility gates map the spec's plain-English rules onto this schema's
-- real vocabulary -- see migration header. Price only participates when the
-- customer set a bound AND the car's currency matches the request's (no
-- FX-conversion table exists anywhere in this schema; a currency mismatch
-- simply doesn't match rather than guessing an exchange rate).
-- ----------------------------------------------------------------------------

create or replace function public.run_car_request_matching(target_request_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  req public.car_requests;
  brand_name text;
  model_name text;
  match_count integer;
begin
  select * into req from public.car_requests where id = target_request_id;
  if not found then
    return 0;
  end if;

  select name into brand_name from public.brands where id = req.brand_id;
  select name into model_name from public.models where id = req.model_id;

  insert into public.car_request_matches (request_id, showroom_id)
  select distinct target_request_id, c.showroom_id
  from public.cars c
  join public.showrooms sr on sr.id = c.showroom_id
  join public.dealers d on d.id = sr.dealer_id
  where c.status = 'PUBLISHED'
    and c.brand_id = req.brand_id
    and c.model_id = req.model_id
    and sr.status = 'APPROVED'
    and d.verification_status = 'APPROVED'
    and (
      c.branch_id is null
      or exists (select 1 from public.showroom_branches b where b.id = c.branch_id and b.is_active)
    )
    and (req.min_year is null or c.year >= req.min_year)
    and (req.max_year is null or c.year <= req.max_year)
    and (
      (req.min_price is null and req.max_price is null)
      or (
        c.price_currency = req.currency
        and (req.min_price is null or c.price_amount >= req.min_price)
        and (req.max_price is null or c.price_amount <= req.max_price)
      )
    )
    and (
      req.governorate is null
      or exists (
        select 1 from public.showroom_branches b
        where b.showroom_id = c.showroom_id and b.is_active and b.governorate = req.governorate
      )
    )
  on conflict (request_id, showroom_id) do nothing;

  get diagnostics match_count = row_count;

  if match_count > 0 then
    -- Dedup per showroom (§55): one notification per matched showroom, not
    -- one per matching vehicle. Two inserts (staff, owner) mirrors the
    -- existing notify_on_new_message() shape.
    insert into public.notifications (profile_id, type, title, body, data)
    select distinct st.profile_id, 'NEW_CAR_REQUEST'::public.notification_type,
      'New car request',
      format('A customer is looking for a %s %s.', brand_name, model_name),
      jsonb_build_object('request_id', target_request_id)
    from public.car_request_matches m
    join public.showroom_staff st on st.showroom_id = m.showroom_id and st.status = 'ACTIVE'
    where m.request_id = target_request_id;

    insert into public.notifications (profile_id, type, title, body, data)
    select distinct d.owner_id, 'NEW_CAR_REQUEST'::public.notification_type,
      'New car request',
      format('A customer is looking for a %s %s.', brand_name, model_name),
      jsonb_build_object('request_id', target_request_id)
    from public.car_request_matches m
    join public.showrooms sr on sr.id = m.showroom_id
    join public.dealers d on d.id = sr.dealer_id
    where m.request_id = target_request_id;

    update public.car_requests set status = 'MATCHING' where id = target_request_id and status = 'OPEN';
  end if;

  return match_count;
end;
$$;

create or replace function public.car_requests_after_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.run_car_request_matching(new.id);
  return new;
end;
$$;

create trigger car_requests_run_matching
  after insert on public.car_requests
  for each row execute function public.car_requests_after_insert();

-- ----------------------------------------------------------------------------
-- Status lifecycle (§12/§13): OPEN -> MATCHING -> RESPONSES_AVAILABLE ->
-- CLOSED, plus CANCELLED (only before any response, §33) and EXPIRED (the
-- opportunistic sweep below). Forging OPEN/MATCHING/RESPONSES_AVAILABLE
-- transitions on one's own row is harmless -- see migration header -- so
-- this trigger's real job is keeping CANCELLED/CLOSED/EXPIRED honest, not
-- gating who may attempt the harmless system-mirroring transitions.
-- ----------------------------------------------------------------------------

create or replace function public.validate_car_request_status_transition()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_is_admin boolean;
  transition_allowed boolean;
begin
  if new.status = old.status then
    return new;
  end if;

  select auth.uid() is null or exists (
    select 1 from public.profiles where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  ) into caller_is_admin;

  if caller_is_admin then
    return new;
  end if;

  transition_allowed := (old.status, new.status) in (
    ('OPEN', 'MATCHING'),
    ('OPEN', 'RESPONSES_AVAILABLE'),
    ('MATCHING', 'RESPONSES_AVAILABLE'),
    ('OPEN', 'CANCELLED'),
    ('MATCHING', 'CANCELLED'),
    ('OPEN', 'CLOSED'),
    ('MATCHING', 'CLOSED'),
    ('RESPONSES_AVAILABLE', 'CLOSED'),
    ('OPEN', 'EXPIRED'),
    ('MATCHING', 'EXPIRED'),
    ('RESPONSES_AVAILABLE', 'EXPIRED')
  );

  if not transition_allowed then
    raise exception 'Invalid car request status transition: % -> %', old.status, new.status;
  end if;

  -- Absolute, not admin-bypassable in spirit but admins already returned
  -- above -- cancelling is only allowed before any dealer has responded.
  if new.status = 'CANCELLED' and old.response_count > 0 then
    raise exception 'A car request with responses can no longer be cancelled -- close it instead.';
  end if;

  return new;
end;
$$;

create trigger car_requests_validate_status_transition
  before update of status on public.car_requests
  for each row execute function public.validate_car_request_status_transition();

create or replace function public.audit_car_request_created()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.write_audit_log('car_request.created', 'car_request', new.id, '{}'::jsonb);
  return new;
end;
$$;

create trigger car_requests_audit_created
  after insert on public.car_requests
  for each row execute function public.audit_car_request_created();

-- Audit + dealer-facing notification for the terminal transitions. EXPIRED
-- is a time-driven fact, not an action by whichever session happened to
-- trigger the opportunistic sweep (expire_due_car_requests) -- it is
-- attributed to no actor, unlike write_audit_log()'s normal auth.uid()
-- stamping, and unlike the separate "NULL auth.uid() means a trusted direct-
-- database context" convention used elsewhere in this schema (auth.uid() is
-- very much a real, just irrelevant, caller here).
create or replace function public.on_car_request_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  action_name text;
  notification_title text;
begin
  if new.status = old.status then
    return new;
  end if;

  action_name := case new.status
    when 'CANCELLED' then 'car_request.cancelled'
    when 'CLOSED' then 'car_request.closed'
    when 'EXPIRED' then 'car_request.expired'
    else null
  end;

  if action_name is null then
    return new;
  end if;

  if new.status = 'EXPIRED' then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (null, action_name, 'car_request', new.id, jsonb_build_object('from', old.status, 'to', new.status));
  else
    perform public.write_audit_log(action_name, 'car_request', new.id, jsonb_build_object('from', old.status, 'to', new.status));
  end if;

  notification_title := case new.status
    when 'CLOSED' then 'Car request closed'
    when 'CANCELLED' then 'Car request cancelled'
    else 'Car request expired'
  end;

  insert into public.notifications (profile_id, type, title, body, data)
  select distinct st.profile_id, 'CAR_REQUEST_STATUS'::public.notification_type, notification_title, null,
    jsonb_build_object('request_id', new.id)
  from public.car_request_matches m
  join public.showroom_staff st on st.showroom_id = m.showroom_id and st.status = 'ACTIVE'
  where m.request_id = new.id;

  insert into public.notifications (profile_id, type, title, body, data)
  select distinct d.owner_id, 'CAR_REQUEST_STATUS'::public.notification_type, notification_title, null,
    jsonb_build_object('request_id', new.id)
  from public.car_request_matches m
  join public.showrooms sr on sr.id = m.showroom_id
  join public.dealers d on d.id = sr.dealer_id
  where m.request_id = new.id;

  return new;
end;
$$;

create trigger car_requests_on_status_change
  after update of status on public.car_requests
  for each row execute function public.on_car_request_status_change();

-- Opportunistic expiry sweep (see migration header) -- callable by any
-- authenticated client, same "safe, narrow, bulk RPC" shape as
-- increment_car_view(). Only ever moves rows forward into EXPIRED based on
-- an objective time comparison; cannot be abused to change anyone's data.
create or replace function public.expire_due_car_requests()
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  expired_count integer;
begin
  update public.car_requests
  set status = 'EXPIRED'
  where status in ('OPEN', 'MATCHING', 'RESPONSES_AVAILABLE')
    and expires_at < now();

  get diagnostics expired_count = row_count;
  return expired_count;
end;
$$;

grant execute on function public.expire_due_car_requests() to authenticated;

-- ----------------------------------------------------------------------------
-- car_request_responses
-- ----------------------------------------------------------------------------

create table public.car_request_responses (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.car_requests (id) on delete cascade,
  dealer_id uuid not null references public.dealers (id),
  showroom_id uuid not null references public.showrooms (id),
  vehicle_id uuid not null references public.cars (id),
  message text,
  status public.car_request_response_status not null default 'SENT',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint car_request_responses_message_length check (message is null or char_length(message) <= 1000)
);

comment on table public.car_request_responses is
  'A dealer''s offer of one specific vehicle against a car_requests row. Insert is only reachable through a real car_request_matches row (§49) plus live ownership/eligibility checks (§46-48) -- see the insert RLS policy.';

-- §37: a showroom should not produce duplicate live responses against the
-- same request with the same vehicle. Partial (excludes WITHDRAWN) so a
-- dealer can withdraw and later re-respond with the same vehicle.
create unique index car_request_responses_no_duplicate_vehicle_idx
  on public.car_request_responses (request_id, vehicle_id)
  where status <> 'WITHDRAWN';

create index car_request_responses_request_id_idx on public.car_request_responses (request_id);
create index car_request_responses_dealer_id_idx on public.car_request_responses (dealer_id);
create index car_request_responses_showroom_id_idx on public.car_request_responses (showroom_id);
create index car_request_responses_vehicle_id_idx on public.car_request_responses (vehicle_id);
create index car_request_responses_status_idx on public.car_request_responses (status);

alter table public.car_request_responses enable row level security;

create policy "car_request_responses_select"
  on public.car_request_responses for select
  to authenticated
  using (
    public.is_showroom_member(showroom_id)
    or public.is_admin()
    or exists (select 1 from public.car_requests r where r.id = request_id and r.customer_id = auth.uid())
  );

-- §46/§47/§48/§49: dealer ownership, showroom validity, and vehicle
-- eligibility are all re-derived from real relationships, never trusted from
-- the client -- and the match itself must already exist (only
-- run_car_request_matching() can create one), so a showroom that was never
-- matched cannot respond regardless of what it claims about the request.
create policy "car_request_responses_insert"
  on public.car_request_responses for insert
  to authenticated
  with check (
    public.is_showroom_member(showroom_id)
    and dealer_id = (select dealer_id from public.showrooms where id = showroom_id)
    and exists (select 1 from public.showrooms sr where sr.id = showroom_id and sr.status = 'APPROVED')
    and exists (
      select 1 from public.cars c
      where c.id = vehicle_id and c.showroom_id = car_request_responses.showroom_id and c.status = 'PUBLISHED'
    )
    and exists (
      select 1 from public.car_request_matches m
      where m.request_id = car_request_responses.request_id and m.showroom_id = car_request_responses.showroom_id
    )
  );

create policy "car_request_responses_update"
  on public.car_request_responses for update
  to authenticated
  using (
    public.is_showroom_member(showroom_id)
    or public.is_admin()
    or exists (select 1 from public.car_requests r where r.id = request_id and r.customer_id = auth.uid())
  )
  with check (
    public.is_showroom_member(showroom_id)
    or public.is_admin()
    or exists (select 1 from public.car_requests r where r.id = request_id and r.customer_id = auth.uid())
  );

create trigger car_request_responses_set_updated_at
  before update on public.car_request_responses
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Response lifecycle (§24): only SENT->VIEWED (customer, on open) and
-- SENT/VIEWED->WITHDRAWN (the responding showroom) are wired -- see
-- migration header for why ACCEPTED/DECLINED are architecture-ready only.
-- ----------------------------------------------------------------------------

create or replace function public.validate_car_request_response_transition()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_is_admin boolean;
begin
  if new.status = old.status then
    return new;
  end if;

  select auth.uid() is null or exists (
    select 1 from public.profiles where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  ) into caller_is_admin;

  if caller_is_admin then
    return new;
  end if;

  if new.status = 'VIEWED' then
    if old.status <> 'SENT' then
      raise exception 'A response can only be marked viewed from SENT.';
    end if;
    if not exists (select 1 from public.car_requests r where r.id = new.request_id and r.customer_id = auth.uid()) then
      raise exception 'Only the requesting customer can mark a response viewed.';
    end if;
  elsif new.status = 'WITHDRAWN' then
    if old.status not in ('SENT', 'VIEWED') then
      raise exception 'Only a sent or viewed response can be withdrawn.';
    end if;
    if not public.is_showroom_member(new.showroom_id) then
      raise exception 'Only the responding showroom can withdraw a response.';
    end if;
  else
    raise exception 'Invalid car request response status transition: % -> %', old.status, new.status;
  end if;

  return new;
end;
$$;

create trigger car_request_responses_validate_transition
  before update of status on public.car_request_responses
  for each row execute function public.validate_car_request_response_transition();

-- response_count is a monotonic running total (like cars.inquiry_count),
-- never decremented on withdrawal -- it answers "how many times has a
-- dealer responded", not "how many live responses exist right now".
create or replace function public.refresh_car_request_on_new_response()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.car_requests
  set
    response_count = response_count + 1,
    status = case when status in ('OPEN', 'MATCHING') then 'RESPONSES_AVAILABLE' else status end
  where id = new.request_id;

  return new;
end;
$$;

create trigger car_request_responses_refresh_parent
  after insert on public.car_request_responses
  for each row execute function public.refresh_car_request_on_new_response();

create or replace function public.notify_customer_on_car_request_response()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  req public.car_requests;
  showroom_name text;
begin
  select * into req from public.car_requests where id = new.request_id;
  select name into showroom_name from public.showrooms where id = new.showroom_id;

  perform public.create_notification(
    req.customer_id, 'NEW_CAR_REQUEST_RESPONSE',
    'New response to your car request',
    format('%s has a vehicle that matches your request.', showroom_name),
    jsonb_build_object('request_id', new.request_id, 'response_id', new.id)
  );

  return new;
end;
$$;

create trigger car_request_responses_notify_customer
  after insert on public.car_request_responses
  for each row execute function public.notify_customer_on_car_request_response();

-- §51: CAR_REQUEST_RESPONSE_CREATED / CAR_REQUEST_RESPONSE_WITHDRAWN activity
-- entries, one function branching on tg_op (same shape as
-- refresh_car_favorite_count()'s INSERT/DELETE branch).
create or replace function public.audit_car_request_response_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    perform public.write_audit_log(
      'car_request_response.created', 'car_request_response', new.id,
      jsonb_build_object('request_id', new.request_id, 'vehicle_id', new.vehicle_id)
    );
    return new;
  end if;

  if new.status = 'WITHDRAWN' and old.status <> 'WITHDRAWN' then
    perform public.write_audit_log(
      'car_request_response.withdrawn', 'car_request_response', new.id,
      jsonb_build_object('request_id', new.request_id)
    );
  end if;
  return new;
end;
$$;

create trigger car_request_responses_audit_created
  after insert on public.car_request_responses
  for each row execute function public.audit_car_request_response_change();

create trigger car_request_responses_audit_withdrawn
  after update of status on public.car_request_responses
  for each row execute function public.audit_car_request_response_change();
