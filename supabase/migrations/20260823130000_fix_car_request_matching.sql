-- Fixes a real, currently-broken bug: run_car_request_matching() (defined in
-- 20260816092000_car_requests.sql) still joins public.showroom_staff to
-- notify "showroom staff" of a new matching request. That table was dropped
-- by 20260816092500_remove_appointments_and_staff.sql, and the later
-- 20260816092700_remove_staff_roles_cleanup.sql updated every OTHER function
-- that referenced showroom_staff (is_showroom_member, manages_showroom,
-- publish_system_notification) but missed this one.
--
-- Because plpgsql function bodies aren't validated against the schema until
-- they actually execute, `create or replace function run_car_request_matching`
-- kept "succeeding" at creation time -- the break only surfaces at runtime,
-- and only when a request actually matches at least one published vehicle
-- (match_count > 0), which is exactly when the AFTER INSERT trigger's
-- exception ("relation \"public.showroom_staff\" does not exist") rolls back
-- the whole INSERT, so submitting a car request fails with a generic
-- database error. Dealers no longer have a "staff" role distinct from the
-- owner (see the same 20260816092700 migration), so this fix simply drops
-- the dead notify-staff block; the owner-notification insert immediately
-- below it already covers every dealer correctly and is left unchanged.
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
