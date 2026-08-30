-- ==============================================================================
-- CARZ IRAQ MIGRATION: Currency-aware car request matching
-- ==============================================================================
-- run_car_request_matching() (currently the version from 20260823130000_fix_
-- car_request_matching.sql) requires c.price_currency = req.currency exactly
-- before a car counts as a price match. In practice this means it almost
-- never matches: dealers list cars in IQD (36 of 37 real listings today) while
-- a customer's car_requests row can independently be USD or IQD (§/schema
-- has always allowed either), so a USD request against IQD inventory silently
-- gets zero matches and sits at OPEN forever -- indistinguishable from "no
-- eligible cars exist" from the dealer's Car Requests list, which is exactly
-- the "list is empty" symptom this migration fixes.
--
-- Adds a single admin-configurable USD<->IQD rate (car_requests.usd_to_iqd_
-- rate, same get_setting_numeric()/platform_settings pattern as every other
-- server-enforced setting in 20260816092200_platform_settings.sql) and uses
-- it to convert the car's price into the request's currency before comparing,
-- instead of requiring both sides to already agree on a currency.
-- ==============================================================================

insert into public.platform_settings (key, category, setting_type, value, default_value, description, allowed_values)
values (
  'car_requests.usd_to_iqd_rate',
  'CAR_REQUESTS',
  'NUMBER',
  '1310',
  '1310',
  'IQD per 1 USD, used by run_car_request_matching() to convert a car''s listed price into a car request''s currency (or vice versa) before comparing against the request''s price range -- without this, a request in one currency can never match inventory listed in the other.',
  null
)
on conflict (key) do nothing;

create or replace function public.validate_setting_value(
  setting_key text,
  expected_type public.setting_type,
  new_value jsonb
)
returns void
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  case expected_type
    when 'BOOLEAN' then
      if jsonb_typeof(new_value) <> 'boolean' then
        raise exception 'Setting % must be a boolean.', setting_key;
      end if;
    when 'NUMBER' then
      if jsonb_typeof(new_value) <> 'number' then
        raise exception 'Setting % must be a number.', setting_key;
      end if;
    when 'STRING' then
      if jsonb_typeof(new_value) <> 'string' then
        raise exception 'Setting % must be a string.', setting_key;
      end if;
    when 'ENUM' then
      if jsonb_typeof(new_value) <> 'string' then
        raise exception 'Setting % must be a string.', setting_key;
      end if;
      if not exists (
        select 1 from public.platform_settings
        where key = setting_key and allowed_values ? (new_value #>> '{}')
      ) then
        raise exception 'Setting % has an invalid value.', setting_key;
      end if;
    when 'JSON' then
      if new_value is null then
        raise exception 'Setting % must be a JSON value.', setting_key;
      end if;
  end case;

  case setting_key
    when 'vehicles.max_images' then
      if (new_value #>> '{}')::numeric <= 0 then
        raise exception 'Maximum images must be greater than 0.';
      end if;
    when 'car_requests.expiration_days' then
      if (new_value #>> '{}')::numeric <= 0 then
        raise exception 'Request expiration days must be greater than 0.';
      end if;
    when 'car_requests.max_active_per_customer' then
      if (new_value #>> '{}')::numeric < 1 then
        raise exception 'Maximum active requests must be at least 1.';
      end if;
    when 'car_requests.usd_to_iqd_rate' then
      if (new_value #>> '{}')::numeric <= 0 then
        raise exception 'Exchange rate must be greater than 0.';
      end if;
    else
      null;
  end case;
end;
$$;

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
  usd_to_iqd_rate numeric;
begin
  select * into req from public.car_requests where id = target_request_id;
  if not found then
    return 0;
  end if;

  select name into brand_name from public.brands where id = req.brand_id;
  select name into model_name from public.models where id = req.model_id;
  usd_to_iqd_rate := public.get_setting_numeric('car_requests.usd_to_iqd_rate', 1310);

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
        (case
          when c.price_currency = req.currency then c.price_amount
          when c.price_currency = 'USD' and req.currency = 'IQD' then c.price_amount * usd_to_iqd_rate
          when c.price_currency = 'IQD' and req.currency = 'USD' then c.price_amount / usd_to_iqd_rate
          else c.price_amount
        end) between coalesce(req.min_price, 0) and coalesce(req.max_price, 'infinity'::numeric)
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
    -- One notification per matched showroom's owner (dealers no longer have
    -- a separate "staff" role -- see 20260816092700_remove_staff_roles_cleanup.sql).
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

-- Re-runs matching for every still-open request against current inventory,
-- so the two requests already stuck at OPEN/zero-matches because of this
-- exact bug (created before this fix existed) pick up their matches
-- immediately instead of needing a new request to be submitted.
do $$
declare
  r record;
begin
  for r in select id from public.car_requests where status = 'OPEN' loop
    perform public.run_car_request_matching(r.id);
  end loop;
end;
$$;
