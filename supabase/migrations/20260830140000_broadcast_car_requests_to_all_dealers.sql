-- ==============================================================================
-- CARZ IRAQ MIGRATION: Broadcast car requests to every approved dealer
-- ==============================================================================
-- Product decision: a car request is no longer narrowed to dealers who carry
-- a matching brand/model/price/year/city -- it goes to every APPROVED
-- showroom under an APPROVED dealer, full stop. Replaces the "similar
-- vehicle in stock" matching engine from 20260816092000_car_requests.sql
-- (most recently updated by 20260830130000_car_request_currency_conversion.sql
-- for USD/IQD matching, which is now moot -- there is no price comparison
-- left to convert for).
--
-- car_request_matches keeps its existing role unchanged: it's still the sole
-- authorization boundary for dealer-side SELECT/INSERT on car_requests /
-- car_request_responses (RLS policies untouched), just populated with every
-- approved showroom instead of a filtered subset.
-- ==============================================================================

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
  select distinct target_request_id, s.id
  from public.showrooms s
  join public.dealers d on d.id = s.dealer_id
  where s.status = 'APPROVED'
    and d.verification_status = 'APPROVED'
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

comment on function public.run_car_request_matching(uuid) is
  'Broadcasts a car request to every APPROVED showroom under an APPROVED dealer -- no brand/model/price/year/city narrowing (product decision, 20260830140000). car_request_matches remains the RLS authorization boundary for dealer-side car_requests/car_request_responses access regardless of how it is populated.';

-- Backfills every still-open request (OPEN, MATCHING, RESPONSES_AVAILABLE) so
-- dealers who were previously filtered out by the old brand/model/price/
-- year/city matching pick up the request immediately, without needing a new
-- request to be submitted. on conflict do nothing inside the function makes
-- this safe to re-run against requests that already have some matches.
do $$
declare
  r record;
begin
  for r in select id from public.car_requests where status in ('OPEN', 'MATCHING', 'RESPONSES_AVAILABLE') loop
    perform public.run_car_request_matching(r.id);
  end loop;
end;
$$;
