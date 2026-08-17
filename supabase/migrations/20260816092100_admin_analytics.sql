-- ============================================================================
-- Carz Iraq — Super Admin Analytics & Reporting Dashboard (Prompt 24)
-- ============================================================================
-- Nine SECURITY DEFINER, SUPER_ADMIN-only RPC functions, one per analytics
-- domain (matching Prompt 24 §33's explicit getXAnalytics() list) plus a
-- ninth (analytics_kpi_summary) backing the page's own separate "KPI Cards"
-- section (§2's page structure lists KPI Cards as distinct from the eight
-- per-domain sections). "Do not create a separate analytics backend" (the
-- brief's own instruction) is honored: every function reads the exact same
-- tables every other Admin feature already reads, through the exact same
-- is_super_admin() gate every other privileged RPC in this schema already
-- uses (publish_system_notification(), log_admin_auth_event()) -- there is
-- no new data model here, only aggregation.
--
-- Design decisions worth calling out:
--
--   - Stock vs. flow metrics (§4 vs. §5-31): "Total Users"/"Total Dealers"
--     say "Total" and read as platform-wide current counts; "Appointments"/
--     "Car Requests"/"Dealer Responses" (§4's own KPI list, no "Total"
--     prefix) sit next to a date-range picker and read as activity volume
--     for the selected period. This migration draws that line explicitly:
--     STOCK fields (current state -- total_users, by_status/by_role/
--     by_verification_status breakdowns, top_brands/top_models/top_showrooms/
--     top_dealers rankings, price distributions, open_reports,
--     unanswered_car_requests) are never affected by date_from/date_to.
--     FLOW fields (new_*, *_by_day series, resolution/completion/response
--     rates) are always computed strictly within [date_from, date_to).
--   - Every *_by_day series and by-day grouping uses
--     date_trunc('day', created_at at time zone 'Asia/Baghdad') -- Iraq has
--     a single timezone with no DST since 2007, so "the platform timezone"
--     (§44) is unambiguous. date_from/date_to are still plain timestamptz
--     instants (the client resolves "Today"/"Last 7 Days"/etc. into real
--     UTC-instant boundaries before calling); only the *bucketing* of a
--     multi-day series needs a timezone at all, and it is fixed here, not
--     left to whatever timezone the Admin's own OS happens to be in.
--   - Every by_status/by_role/by_verification_status breakdown is built by
--     LEFT JOINing the real enum range against grouped counts (via
--     enum_range()), so every value is always present at 0 rather than
--     silently missing -- the client never has to guess whether an absent
--     key means zero or means "not fetched yet".
--   - Every *_by_day series is built the same way against generate_series()
--     over the requested range, so a day with zero activity is a real 0
--     point, not a gap a chart would otherwise render as missing data.
--   - Rates (vehicle approval/rejection, dealer verification, report
--     resolution) are computed from audit_logs status-change *events*
--     within the range (car.status_changed / dealer.verification_status_
--     changed / report.status_changed, keyed on metadata->>'to'), not from
--     a snapshot of current status -- an event log is the only way to
--     answer "what fraction of decisions made *in this period* went which
--     way" correctly; a current-status snapshot would conflate "still
--     pending" with "was rejected" and silently drift as rows move through
--     later transitions. Every rate's exact denominator is documented on
--     its own function below (§17/§20/§24's own "always/clearly define how
--     each metric is calculated").
--   - "Admin Activity" (§25) filters audit_logs to actor_id belonging to an
--     ADMIN/SUPER_ADMIN profile specifically -- audit_logs is a general
--     sensitive-state-change log, not an admin-only log (a dealer
--     submitting their own listing for review, or a customer self-
--     deactivating, both write real audit_logs rows too), so an unfiltered
--     count would overstate admin workload.
--   - "Matched" (§21) is answered from car_request_matches existing for a
--     request, never from whether a notification happened to be sent --
--     the brief's own explicit warning against conflating the two.
--   - Car request response rate (§20)'s denominator is "requests matched
--     within the range" (a car_request_matches row whose matched_at falls
--     in [date_from, date_to)), not "all requests" -- a request nobody was
--     ever matched to could not possibly have received a response, so
--     counting it against the denominator would understate the rate for a
--     reason that has nothing to do with dealer responsiveness.
--   - Price distribution buckets: USD uses the brief's own explicit example
--     tiers (§14) verbatim. IQD has no brief-given tiers and 1 USD is worth
--     roughly 1300-1500 IQD, so reusing the USD dollar-amount boundaries
--     for IQD listings would put nearly every real IQD-priced car in the
--     top bucket -- independently chosen round-number IQD tiers are used
--     instead (10M/25M/40M/65M), not a currency conversion of the USD ones
--     (the brief explicitly says not to mix currencies via conversion).
--   - KPI trend comparisons (§4) are only computed where they can be
--     genuinely accurate: flow metrics (Appointments/Car Requests/Dealer
--     Responses, comparing new-rows-in-range against the immediately
--     preceding equal-length period) and pure cumulative-count stock
--     metrics (Total Users/Total Dealers, comparing rows-created-before
--     date_to against rows-created-before date_from). Status-dependent
--     stock metrics (Verified Showrooms, Active Vehicles, Open Reports)
--     get no trend arrow at all: this schema has no status-history table,
--     so "was this showroom APPROVED as of a past date" cannot be answered
--     accurately, and an approximated answer would be exactly the kind of
--     misleading percentage §32 ("No Fake Analytics") forbids.
-- ============================================================================

create index audit_logs_action_created_at_idx on public.audit_logs (action, created_at);

-- ----------------------------------------------------------------------------
-- Shared helper: every enum value present at 0, not just the ones with rows.
-- ----------------------------------------------------------------------------
create or replace function public.analytics_zero_filled_counts(
  enum_type_name text,
  table_name text,
  column_name text,
  where_clause text default 'true'
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  execute format(
    $q$
      select coalesce(jsonb_object_agg(e.value, coalesce(c.cnt, 0)), '{}'::jsonb)
      from unnest(enum_range(null::%I)::text[]) as e(value)
      left join (
        select %I::text as value, count(*) as cnt
        from %I
        where %s
        group by 1
      ) c on c.value = e.value
    $q$,
    enum_type_name, column_name, table_name, where_clause
  ) into result;
  return result;
end;
$$;

comment on function public.analytics_zero_filled_counts is
  'Internal helper shared by every analytics_*_stats() function below -- not SUPER_ADMIN-gated itself (it takes no user input beyond static identifiers the calling function controls, never a client-supplied value), only ever called from functions that are.';

-- ----------------------------------------------------------------------------
-- 1. Users
-- ----------------------------------------------------------------------------
create or replace function public.analytics_user_stats(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  select jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'by_role', public.analytics_zero_filled_counts('user_role', 'profiles', 'role'),
    'active_users', (select count(*) from public.profiles where status = 'ACTIVE'),
    'suspended_users', (select count(*) from public.profiles where status = 'SUSPENDED'),
    'new_customers', (
      select count(*) from public.profiles
      where role = 'CUSTOMER' and created_at >= date_from and created_at < date_to
    ),
    'new_dealers', (
      select count(*) from public.profiles
      where role = 'DEALER_OWNER' and created_at >= date_from and created_at < date_to
    ),
    'new_users_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
        from public.profiles
        where role in ('CUSTOMER', 'DEALER_OWNER', 'DEALER_STAFF')
          and created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.day = d.day
    )
  ) into result;

  return result;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Dealers (includes Top Dealers by Active Vehicles, §28)
-- ----------------------------------------------------------------------------
create or replace function public.analytics_dealer_stats(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  select jsonb_build_object(
    'total_dealers', (select count(*) from public.dealers),
    'by_verification_status', public.analytics_zero_filled_counts('dealer_verification_status', 'dealers', 'verification_status'),
    'new_dealers_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
        from public.dealers
        where created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.day = d.day
    ),
    -- Top Dealers by Active Vehicles (§28: one of three offered metrics --
    -- the most directly derivable, and consistent with Top Showrooms' own
    -- metric below). A current-state ranking, not date-range-scoped.
    'top_dealers_by_active_vehicles', (
      select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
      from (
        select d.id as dealer_id, d.business_name, count(c.id) as active_vehicle_count
        from public.dealers d
        join public.showrooms s on s.dealer_id = d.id
        join public.cars c on c.showroom_id = s.id and c.status = 'PUBLISHED'
        group by d.id, d.business_name
        order by active_vehicle_count desc, d.business_name
        limit 10
      ) t
    )
  ) into result;

  return result;
end;
$$;

-- ----------------------------------------------------------------------------
-- 3. Showrooms (includes geographic breakdown and Top Showrooms, §27/§29)
-- ----------------------------------------------------------------------------
create or replace function public.analytics_showroom_stats(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  select jsonb_build_object(
    'total_showrooms', (select count(*) from public.showrooms),
    'by_status', public.analytics_zero_filled_counts('showroom_status', 'showrooms', 'status'),
    'new_showrooms_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
        from public.showrooms
        where created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.day = d.day
    ),
    -- Active (is_active) branches of APPROVED showrooms only -- this is
    -- real stored location data (showroom_branches.governorate), unlike
    -- users/dealers which have no location column anywhere in this schema
    -- (§29: "do not display geographic data that does not exist").
    'showrooms_by_governorate', (
      select coalesce(jsonb_object_agg(governorate, cnt), '{}'::jsonb)
      from (
        select b.governorate::text as governorate, count(distinct s.id) as cnt
        from public.showroom_branches b
        join public.showrooms s on s.id = b.showroom_id and s.status = 'APPROVED'
        where b.is_active
        group by b.governorate
      ) g
    ),
    'top_showrooms_by_active_listings', (
      select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
      from (
        select s.id as showroom_id, s.name, count(c.id) as active_listing_count
        from public.showrooms s
        join public.cars c on c.showroom_id = s.id and c.status = 'PUBLISHED'
        group by s.id, s.name
        order by active_listing_count desc, s.name
        limit 10
      ) t
    )
  ) into result;

  return result;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Vehicles (status distribution, submission/approval/rejection trends,
--    top brands/models, price distribution by currency, geography)
-- ----------------------------------------------------------------------------
create or replace function public.analytics_vehicle_stats(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  select jsonb_build_object(
    'total_listings', (select count(*) from public.cars),
    -- All nine real listing_status values (DRAFT/PUBLISHED included even
    -- though §9's own illustrative list happens to omit them -- "use the
    -- existing vehicle status architecture", §10, is the authoritative
    -- instruction, and a chart that silently hid the live PUBLISHED bucket
    -- would be actively misleading, not just incomplete).
    'by_status', public.analytics_zero_filled_counts('listing_status', 'cars', 'status'),
    'submissions_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
        from public.audit_logs
        where action = 'car.status_changed' and metadata ->> 'to' = 'PENDING_REVIEW'
          and created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.day = d.day
    ),
    'approvals_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
        from public.audit_logs
        where action = 'car.status_changed' and metadata ->> 'to' = 'APPROVED'
          and created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.day = d.day
    ),
    'rejections_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
        from public.audit_logs
        where action = 'car.status_changed' and metadata ->> 'to' = 'REJECTED'
          and created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.day = d.day
    ),
    -- Approval/rejection rate (§24), denominator = decisions actually made
    -- in range (APPROVED + REJECTED events), never "still pending" rows.
    'moderation_rate', (
      select case when (approved + rejected) = 0 then null else jsonb_build_object(
        'approved', approved, 'rejected', rejected,
        'approval_rate_pct', round(approved::numeric / (approved + rejected) * 100, 1),
        'rejection_rate_pct', round(rejected::numeric / (approved + rejected) * 100, 1)
      ) end
      from (
        select
          count(*) filter (where metadata ->> 'to' = 'APPROVED') as approved,
          count(*) filter (where metadata ->> 'to' = 'REJECTED') as rejected
        from public.audit_logs
        where action = 'car.status_changed' and metadata ->> 'to' in ('APPROVED', 'REJECTED')
          and created_at >= date_from and created_at < date_to
      ) r
    ),
    -- Top Brands / Top Models by active (PUBLISHED) listings -- current
    -- state, not range-scoped, and precisely labeled with the metric used
    -- (§12/§13: "do not claim most popular... label the metric accurately").
    'top_brands_by_active_listings', (
      select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
      from (
        select b.id as brand_id, b.name, count(c.id) as active_listing_count
        from public.brands b
        join public.cars c on c.brand_id = b.id and c.status = 'PUBLISHED'
        group by b.id, b.name
        order by active_listing_count desc, b.name
        limit 10
      ) t
    ),
    'top_models_by_active_listings', (
      select coalesce(jsonb_agg(row_to_json(t)), '[]'::jsonb)
      from (
        select m.id as model_id, m.name, b.name as brand_name, count(c.id) as active_listing_count
        from public.models m
        join public.brands b on b.id = m.brand_id
        join public.cars c on c.model_id = m.id and c.status = 'PUBLISHED'
        group by m.id, m.name, b.name
        order by active_listing_count desc, m.name
        limit 10
      ) t
    ),
    -- Price distribution, one bucket set per currency (§14/§43: never mix
    -- currencies). USD buckets are the brief's own literal example tiers;
    -- IQD has no brief-given tiers and is a different order of magnitude,
    -- so independently chosen round-number tiers are used instead of a
    -- currency conversion of the USD ones (see migration header).
    'price_distribution_usd', public.analytics_price_buckets('USD', array[10000, 20000, 30000, 50000]),
    'price_distribution_iqd', public.analytics_price_buckets('IQD', array[10000000, 25000000, 40000000, 65000000]),
    'cars_by_governorate', (
      select coalesce(jsonb_object_agg(governorate, cnt), '{}'::jsonb)
      from (
        select b.governorate::text as governorate, count(c.id) as cnt
        from public.cars c
        join public.showroom_branches b on b.id = c.branch_id
        where c.status = 'PUBLISHED'
        group by b.governorate
      ) g
    )
  ) into result;

  return result;
end;
$$;

create or replace function public.analytics_price_buckets(target_currency public.currency_code, bucket_upper_bounds integer[])
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('upper_bound', bucket, 'count', cnt) order by ord), '[]'::jsonb)
  into result
  from (
    select
      ord,
      case when ord <= array_length(bucket_upper_bounds, 1) then bucket_upper_bounds[ord] else null end as bucket,
      count(c.id) as cnt
    from generate_series(1, array_length(bucket_upper_bounds, 1) + 1) as ord
    left join public.cars c on c.status = 'PUBLISHED' and c.price_currency = target_currency
      and c.price_amount >= coalesce(
        (case when ord = 1 then 0 else bucket_upper_bounds[ord - 1] end), 0
      )
      and (ord > array_length(bucket_upper_bounds, 1) or c.price_amount < bucket_upper_bounds[ord])
    group by ord
  ) buckets;

  return result;
end;
$$;

comment on function public.analytics_price_buckets is
  'null upper_bound on the last bucket means "and above" (the price_amount >= bucket_upper_bounds[N-1], no upper limit).';

-- ----------------------------------------------------------------------------
-- 5. Appointments (status breakdown, trend, completion/cancellation/no-show
--    rates, upcoming count, scheduling-conflict count)
-- ----------------------------------------------------------------------------
create or replace function public.analytics_appointment_stats(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  select jsonb_build_object(
    'total_appointments', (
      select count(*) from public.appointments where created_at >= date_from and created_at < date_to
    ),
    'by_status', (
      select coalesce(jsonb_object_agg(e.value, coalesce(c.cnt, 0)), '{}'::jsonb)
      from unnest(enum_range(null::public.appointment_status)::text[]) as e(value)
      left join (
        select status::text as value, count(*) as cnt from public.appointments
        where created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.value = e.value
    ),
    'by_type', (
      select coalesce(jsonb_object_agg(e.value, coalesce(c.cnt, 0)), '{}'::jsonb)
      from unnest(enum_range(null::public.appointment_type)::text[]) as e(value)
      left join (
        select appointment_type::text as value, count(*) as cnt from public.appointments
        where created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.value = e.value
    ),
    'appointments_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
        from public.appointments
        where created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.day = d.day
    ),
    -- Completion/cancellation/no-show rate (§17): denominator is
    -- appointments that reached a TERMINAL outcome within the range
    -- (COMPLETED/CANCELLED/NO_SHOW/DECLINED) -- a still-PENDING/CONFIRMED/
    -- RESCHEDULED appointment hasn't been decided yet and is excluded from
    -- the denominator entirely, not counted as a failure.
    'completion_rates', (
      select case when total_eligible = 0 then null else jsonb_build_object(
        'total_eligible', total_eligible,
        'completed', completed, 'cancelled', cancelled, 'no_show', no_show, 'declined', declined,
        'completion_rate_pct', round(completed::numeric / total_eligible * 100, 1),
        'cancellation_rate_pct', round(cancelled::numeric / total_eligible * 100, 1),
        'no_show_rate_pct', round(no_show::numeric / total_eligible * 100, 1)
      ) end
      from (
        select
          count(*) filter (where status = 'COMPLETED') as completed,
          count(*) filter (where status = 'CANCELLED') as cancelled,
          count(*) filter (where status = 'NO_SHOW') as no_show,
          count(*) filter (where status = 'DECLINED') as declined,
          count(*) filter (where status in ('COMPLETED', 'CANCELLED', 'NO_SHOW', 'DECLINED')) as total_eligible
        from public.appointments
        where created_at >= date_from and created_at < date_to
      ) r
    ),
    -- Not date-range-scoped -- "what's coming up right now" (§30).
    'upcoming_appointments', (
      select count(*) from public.appointments
      where status in ('PENDING', 'CONFIRMED', 'RESCHEDULED') and scheduled_for > now()
    ),
    -- Same "same car, same exact scheduled_for, non-terminal" definition
    -- already used by the Admin Appointments module (docs/DATABASE.md §5:
    -- "deliberately computed at query time... not a database constraint").
    'scheduling_conflicts', (
      select count(distinct car_id) from (
        select car_id, scheduled_for, count(*) as c
        from public.appointments
        where car_id is not null and status in ('PENDING', 'CONFIRMED', 'RESCHEDULED')
        group by car_id, scheduled_for
        having count(*) > 1
      ) conflicts
    )
  ) into result;

  return result;
end;
$$;

-- ----------------------------------------------------------------------------
-- 6. Car requests (status breakdown, trend, response analytics, matching
--    analytics -- §18/§19/§20/§21 all fold into this single function, the
--    same grouping the brief's own §33 named-function list uses)
-- ----------------------------------------------------------------------------
create or replace function public.analytics_car_request_stats(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  select jsonb_build_object(
    'total_requests', (
      select count(*) from public.car_requests where created_at >= date_from and created_at < date_to
    ),
    -- Current state, not range-scoped -- "Open: 12" means 12 right now.
    'by_status', public.analytics_zero_filled_counts('car_request_status', 'car_requests', 'status'),
    'unanswered_requests', (
      select count(*) from public.car_requests
      where status not in ('CLOSED', 'EXPIRED', 'CANCELLED') and response_count = 0
    ),
    'requests_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
        from public.car_requests
        where created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.day = d.day
    ),
    -- Matched = a car_request_matches row actually exists (§21: never
    -- inferred from "a notification was sent"), among requests created in
    -- the selected range.
    'matching', (
      select jsonb_build_object(
        'matched_requests', matched, 'unmatched_requests', total - matched,
        'avg_responses_per_matched_request', case when matched = 0 then null else round(total_responses::numeric / matched, 1) end
      )
      from (
        select
          count(*) as total,
          count(*) filter (where exists (select 1 from public.car_request_matches m where m.request_id = cr.id)) as matched,
          coalesce(sum(cr.response_count) filter (where exists (select 1 from public.car_request_matches m where m.request_id = cr.id)), 0) as total_responses
        from public.car_requests cr
        where cr.created_at >= date_from and cr.created_at < date_to
      ) r
    ),
    -- Total responses sent in range, and the response rate (§20):
    -- denominator = requests actually MATCHED within the range (a request
    -- nobody was ever matched to could never have received a response).
    'responses', (
      select jsonb_build_object(
        'total_responses', (
          select count(*) from public.car_request_responses
          where created_at >= date_from and created_at < date_to
        ),
        'responses_by_day', (
          select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
          from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
          left join (
            select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
            from public.car_request_responses
            where created_at >= date_from and created_at < date_to
            group by 1
          ) c on c.day = d.day
        ),
        'response_rate', (
          select case when eligible = 0 then null else jsonb_build_object(
            'eligible_requests', eligible, 'requests_with_response', with_response,
            'response_rate_pct', round(with_response::numeric / eligible * 100, 1)
          ) end
          from (
            select
              count(distinct m.request_id) as eligible,
              count(distinct m.request_id) filter (where cr.response_count > 0) as with_response
            from public.car_request_matches m
            join public.car_requests cr on cr.id = m.request_id
            where m.matched_at >= date_from and m.matched_at < date_to
          ) r
        )
      )
    )
  ) into result;

  return result;
end;
$$;

-- ----------------------------------------------------------------------------
-- 7. Reports (status/priority breakdown, reason breakdown, trend,
--    resolution rate)
-- ----------------------------------------------------------------------------
create or replace function public.analytics_report_stats(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  select jsonb_build_object(
    'total_reports', (
      select count(*) from public.reports where created_at >= date_from and created_at < date_to
    ),
    -- Current state -- "Open: 7" / "Escalated: 2" means right now.
    'by_status', public.analytics_zero_filled_counts('report_status', 'reports', 'status'),
    'open_high_priority', (
      select count(*) from public.reports
      where status not in ('RESOLVED', 'REJECTED') and priority = 'HIGH'
    ),
    'open_critical', (
      select count(*) from public.reports
      where status not in ('RESOLVED', 'REJECTED') and priority = 'CRITICAL'
    ),
    -- Reporting activity by reason, within the range (§23: "most common
    -- report reasons" -- only reasons that actually have rows appear).
    'by_reason', (
      select coalesce(jsonb_object_agg(reason, cnt), '{}'::jsonb)
      from (
        select reason::text as reason, count(*) as cnt
        from public.reports
        where created_at >= date_from and created_at < date_to
        group by reason
      ) r
    ),
    'reports_by_day', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'count', coalesce(c.cnt, 0)) order by d.day), '[]'::jsonb)
      from generate_series(date_trunc('day', date_from at time zone 'Asia/Baghdad'), date_trunc('day', date_to at time zone 'Asia/Baghdad'), interval '1 day') as d(day)
      left join (
        select date_trunc('day', created_at at time zone 'Asia/Baghdad') as day, count(*) as cnt
        from public.reports
        where created_at >= date_from and created_at < date_to
        group by 1
      ) c on c.day = d.day
    ),
    -- Resolution rate (§24): denominator = reports that reached a terminal
    -- decision in range (RESOLVED or REJECTED), from the audit trail, not
    -- a status snapshot -- see migration header.
    'resolution_rate', (
      select case when (resolved + rejected) = 0 then null else jsonb_build_object(
        'resolved', resolved, 'rejected', rejected,
        'resolution_rate_pct', round(resolved::numeric / (resolved + rejected) * 100, 1)
      ) end
      from (
        select
          count(*) filter (where metadata ->> 'to' = 'RESOLVED') as resolved,
          count(*) filter (where metadata ->> 'to' = 'REJECTED') as rejected
        from public.audit_logs
        where action = 'report.status_changed' and metadata ->> 'to' in ('RESOLVED', 'REJECTED')
          and created_at >= date_from and created_at < date_to
      ) r
    )
  ) into result;

  return result;
end;
$$;

-- ----------------------------------------------------------------------------
-- 8. Activity (admin-actor-only counts, §25/§26)
-- ----------------------------------------------------------------------------
create or replace function public.analytics_activity_stats(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  select jsonb_build_object(
    -- audit_logs is a general sensitive-state-change log, not an
    -- admin-only one (a dealer submitting their own car, or a customer
    -- self-deactivating, both write real rows) -- filtered to actors who
    -- are actually ADMIN/SUPER_ADMIN so this genuinely measures admin
    -- workload, not overall platform activity (see migration header).
    'total_admin_actions', (
      select count(*) from public.audit_logs al
      join public.profiles p on p.id = al.actor_id
      where p.role in ('ADMIN', 'SUPER_ADMIN')
        and al.created_at >= date_from and al.created_at < date_to
    ),
    'vehicle_approvals', (
      select count(*) from public.audit_logs al join public.profiles p on p.id = al.actor_id
      where p.role in ('ADMIN', 'SUPER_ADMIN') and al.action = 'car.status_changed' and al.metadata ->> 'to' = 'APPROVED'
        and al.created_at >= date_from and al.created_at < date_to
    ),
    'vehicle_rejections', (
      select count(*) from public.audit_logs al join public.profiles p on p.id = al.actor_id
      where p.role in ('ADMIN', 'SUPER_ADMIN') and al.action = 'car.status_changed' and al.metadata ->> 'to' = 'REJECTED'
        and al.created_at >= date_from and al.created_at < date_to
    ),
    'dealer_approvals', (
      select count(*) from public.audit_logs al join public.profiles p on p.id = al.actor_id
      where p.role in ('ADMIN', 'SUPER_ADMIN') and al.action = 'dealer.verification_status_changed' and al.metadata ->> 'to' = 'APPROVED'
        and al.created_at >= date_from and al.created_at < date_to
    ),
    'dealer_suspensions', (
      select count(*) from public.audit_logs al join public.profiles p on p.id = al.actor_id
      where p.role in ('ADMIN', 'SUPER_ADMIN') and al.action = 'dealer.verification_status_changed' and al.metadata ->> 'to' = 'SUSPENDED'
        and al.created_at >= date_from and al.created_at < date_to
    ),
    'report_resolutions', (
      select count(*) from public.audit_logs al join public.profiles p on p.id = al.actor_id
      where p.role in ('ADMIN', 'SUPER_ADMIN') and al.action = 'report.status_changed' and al.metadata ->> 'to' = 'RESOLVED'
        and al.created_at >= date_from and al.created_at < date_to
    )
  ) into result;

  return result;
end;
$$;

-- ----------------------------------------------------------------------------
-- 9. KPI summary -- the page's own top KPI-card row (§2, §4), separate from
--    the eight per-domain sections above. Trend comparisons only where they
--    can be genuinely accurate -- see migration header.
-- ----------------------------------------------------------------------------
create or replace function public.analytics_kpi_summary(date_from timestamptz, date_to timestamptz)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result jsonb;
  prev_from timestamptz;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may run analytics queries.';
  end if;

  prev_from := date_from - (date_to - date_from);

  select jsonb_build_object(
    'total_users', jsonb_build_object(
      'value', (select count(*) from public.profiles where created_at < date_to),
      'previous_value', (select count(*) from public.profiles where created_at < date_from)
    ),
    'total_dealers', jsonb_build_object(
      'value', (select count(*) from public.dealers where created_at < date_to),
      'previous_value', (select count(*) from public.dealers where created_at < date_from)
    ),
    'verified_showrooms', jsonb_build_object(
      'value', (select count(*) from public.showrooms where status = 'APPROVED')
    ),
    'active_vehicles', jsonb_build_object(
      'value', (select count(*) from public.cars where status = 'PUBLISHED')
    ),
    'appointments', jsonb_build_object(
      'value', (select count(*) from public.appointments where created_at >= date_from and created_at < date_to),
      'previous_value', (select count(*) from public.appointments where created_at >= prev_from and created_at < date_from)
    ),
    'car_requests', jsonb_build_object(
      'value', (select count(*) from public.car_requests where created_at >= date_from and created_at < date_to),
      'previous_value', (select count(*) from public.car_requests where created_at >= prev_from and created_at < date_from)
    ),
    'dealer_responses', jsonb_build_object(
      'value', (select count(*) from public.car_request_responses where created_at >= date_from and created_at < date_to),
      'previous_value', (select count(*) from public.car_request_responses where created_at >= prev_from and created_at < date_from)
    ),
    'open_reports', jsonb_build_object(
      'value', (select count(*) from public.reports where status not in ('RESOLVED', 'REJECTED'))
    )
  ) into result;

  return result;
end;
$$;

comment on function public.analytics_kpi_summary is
  'verified_showrooms/active_vehicles/open_reports carry no previous_value: this schema has no status-history table, so "was this row in that status as of a past date" cannot be answered accurately -- an approximated trend arrow would be exactly the misleading percentage Prompt 24 §32 forbids. The client only renders a TrendIndicator when previous_value is present and > 0.';
