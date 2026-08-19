-- ============================================================================
-- Carz Iraq — Appointment availability RPC (Prompt 31 Phase H)
-- ============================================================================
-- The one genuinely new server-side piece the customer booking flow needs:
-- given a branch, a date, and an appointment type, return the bookable slot
-- start times for that day. SECURITY DEFINER is required, not incidental --
-- appointments_select (20260816091000_rls_policies.sql) only lets a caller
-- read their own appointments (or a showroom member read their showroom's),
-- so a plain customer-scoped query would see every OTHER customer's booked
-- slots at that branch as "available", double-booking risk. This function
-- looks at every appointment at the branch regardless of caller, exactly the
-- same "self-verifying wrapper" shape as run_car_request_matching().
--
-- Design notes:
--   - Working hours come from showroom_branches.working_hours (jsonb,
--     {"sun": {"open": "09:00", "close": "18:00"}, "fri": null}, see
--     20260816090300_dealers_and_showrooms.sql) for the requested date's
--     weekday. A missing key or an explicit null both mean closed that day.
--   - Slot duration is derived per appointment_type from the Tier-2
--     appointments.default_duration_*_minutes settings (Prompt 25) via
--     get_appointment_type_duration_minutes() below -- this RPC and
--     get_appointment_availability() are their first real consumer, per
--     docs/DATABASE.md §9.2's own "stored, described, not yet wired" note.
--     INSPECTION/OTHER have no dedicated setting key (Prompt 25 never named
--     one for them); 30 minutes is this function's own reasonable default,
--     not a fabricated setting.
--   - "Fixed-size granularity" (no duration column on appointments itself):
--     each existing appointment's own window is re-derived the same way
--     (its own type's duration), so two different-duration appointment
--     types at the same branch still correctly exclude true overlaps, not
--     just exact-start-time collisions.
--   - Bounded by appointments.min_booking_notice_hours (too-soon slots
--     today) and appointments.max_advance_booking_days (dates too far out)
--     -- both Tier-2, both unread by anything until now.
-- ============================================================================

create or replace function public.get_appointment_type_duration_minutes(target_type public.appointment_type)
returns numeric
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select case target_type
    when 'TEST_DRIVE' then public.get_setting_numeric('appointments.default_duration_test_drive_minutes', 30)
    when 'SHOWROOM_VISIT' then public.get_setting_numeric('appointments.default_duration_viewing_minutes', 30)
    when 'CONSULTATION' then public.get_setting_numeric('appointments.default_duration_consultation_minutes', 60)
    else 30
  end;
$$;

create or replace function public.get_appointment_availability(
  target_branch_id uuid,
  target_date date,
  target_type public.appointment_type
)
returns table (slot_start timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  day_key text;
  day_hours jsonb;
  open_time time;
  close_time time;
  open_ts timestamptz;
  close_ts timestamptz;
  duration_interval interval;
  earliest_allowed timestamptz;
  latest_allowed_date date;
begin
  select working_hours into day_hours
    from public.showroom_branches
    where id = target_branch_id and is_active;
  if day_hours is null then
    return; -- branch not found, or inactive
  end if;

  latest_allowed_date := current_date + public.get_setting_numeric('appointments.max_advance_booking_days', 60)::integer;
  if target_date < current_date or target_date > latest_allowed_date then
    return;
  end if;

  day_key := lower(to_char(target_date, 'Dy'));
  day_hours := day_hours -> day_key;
  if day_hours is null then
    return; -- closed that day
  end if;

  open_time := (day_hours ->> 'open')::time;
  close_time := (day_hours ->> 'close')::time;
  if open_time is null or close_time is null or open_time >= close_time then
    return;
  end if;

  open_ts := (target_date + open_time)::timestamptz;
  close_ts := (target_date + close_time)::timestamptz;
  duration_interval := (public.get_appointment_type_duration_minutes(target_type) || ' minutes')::interval;
  earliest_allowed := now() + (public.get_setting_numeric('appointments.min_booking_notice_hours', 2) || ' hours')::interval;

  return query
    select candidate
    from generate_series(open_ts, close_ts - duration_interval, duration_interval) as candidate
    where candidate >= earliest_allowed
      and not exists (
        select 1 from public.appointments a
        where a.branch_id = target_branch_id
          and a.status not in ('CANCELLED', 'DECLINED')
          and a.scheduled_for < candidate + duration_interval
          and a.scheduled_for + (
                (public.get_appointment_type_duration_minutes(a.appointment_type) || ' minutes')::interval
              ) > candidate
      )
    order by candidate;
end;
$$;

grant execute on function public.get_appointment_type_duration_minutes(public.appointment_type) to authenticated;
grant execute on function public.get_appointment_availability(uuid, date, public.appointment_type) to authenticated;
