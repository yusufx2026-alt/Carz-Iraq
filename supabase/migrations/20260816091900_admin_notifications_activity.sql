-- ============================================================================
-- Carz Iraq — Admin Notification Center, Activity & Audit (Super Admin)
-- ============================================================================
-- Extends the existing notification (20260816090700_notifications_and_
-- reports.sql) and audit_logs (20260816091200_audit_logs.sql) architecture
-- rather than creating a second one, per Prompt 22's explicit "do not
-- create a second notification or activity architecture." Concretely:
--
--   - notification_type gains eight admin-facing values. notifications
--     gains a `priority` column so the Admin notification center can
--     present LOW/NORMAL/HIGH/CRITICAL the same way Reports/Appointments
--     already do.
--   - Four new AFTER triggers fan an admin-alert notification out to every
--     ADMIN/SUPER_ADMIN profile via one set-based INSERT...SELECT (not a
--     per-admin loop) when a dealer registers, a showroom or vehicle is
--     submitted for review, or a HIGH/CRITICAL-priority report is filed.
--     Routine LOW/NORMAL reports are deliberately not pushed -- the
--     existing Dashboard already surfaces open/high-priority/critical
--     counts passively (this is the same "don't notify admins about every
--     normal event" restraint docs/ARCHITECTURE.md §17 already applied
--     when admin-wide report fan-out was first considered and deferred;
--     this phase narrows it to just the reports that actually warrant an
--     interruption instead of building it unconditionally).
--     APPOINTMENT_CONFLICT is added to the enum as an architecture-ready
--     value (the Admin Appointments module, Prompt 21, already surfaces
--     conflicts passively via its own statistics/list/detail views) but
--     has no trigger of its own this phase -- detecting a *newly created*
--     conflict from inside a row-level trigger needs a same-table
--     self-join that's disproportionate for what the Admin UI already
--     shows live.
--   - Activity and Audit are explicitly the same underlying audit_logs
--     data (Prompt 22 §24: "Both may use the same underlying audit
--     architecture where appropriate") -- Activity is the broad feed,
--     Audit is a curated security-sensitive subset, both computed in the
--     Admin app's service layer from the existing table, so this
--     migration adds no new history table for either. The one genuine gap
--     it does fill is admin login/logout: Supabase Auth session events
--     aren't a table this schema can attach a trigger to, so
--     log_admin_auth_event() is a narrow, self-verifying, client-invoked
--     wrapper around the existing write_audit_log() helper -- deliberately
--     not exposing write_audit_log() itself to direct client RPC calls,
--     which would let any authenticated role forge arbitrary action/
--     entity_type/metadata combinations into audit_logs.
--   - system_notifications is the one genuinely new table: admin-authored
--     platform announcements (EN+AR title/message, priority, audience,
--     optional schedule/expiry) are a fundamentally different shape than
--     a per-user notifications row -- one row of broadcast content
--     regardless of audience size, not a single recipient -- the same
--     reasoning report_notes got its own table in Prompt 20 while
--     everything else in Reports reused audit_logs. Delivery still goes
--     through the existing notifications table via
--     publish_system_notification(), a single set-based INSERT...SELECT
--     per audience, not a second delivery mechanism. Scheduling stores
--     scheduled_at and stops there, per Prompt 22 §16's own instruction
--     ("do not create a separate scheduling engine") -- actually firing a
--     scheduled announcement at its scheduled time needs a cron-style
--     job (pg_cron / a Supabase Edge Function on a schedule) that isn't
--     provisioned in this environment; "Send Now" (calling
--     publish_system_notification() immediately after insert) is fully
--     wired and works today.

alter type public.notification_type add value if not exists 'NEW_DEALER';
alter type public.notification_type add value if not exists 'NEW_SHOWROOM';
alter type public.notification_type add value if not exists 'NEW_VEHICLE_SUBMISSION';
alter type public.notification_type add value if not exists 'NEW_REPORT';
alter type public.notification_type add value if not exists 'CRITICAL_REPORT';
alter type public.notification_type add value if not exists 'APPOINTMENT_CONFLICT';
alter type public.notification_type add value if not exists 'SYSTEM_ALERT';
alter type public.notification_type add value if not exists 'SYSTEM_ANNOUNCEMENT';

create type public.notification_priority as enum ('LOW', 'NORMAL', 'HIGH', 'CRITICAL');
create type public.notification_audience as enum ('ALL_USERS', 'CUSTOMERS', 'DEALERS', 'SPECIFIC_USER', 'SPECIFIC_DEALER');

alter table public.notifications add column priority public.notification_priority not null default 'NORMAL';

-- ----------------------------------------------------------------------------
-- Admin login/logout audit trail.
-- ----------------------------------------------------------------------------
create or replace function public.log_admin_auth_event(event_type text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if event_type not in ('LOGIN', 'LOGOUT') then
    raise exception 'Invalid admin auth event type: %', event_type;
  end if;
  if not exists (
    select 1 from public.profiles where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  ) then
    raise exception 'Only an admin may log an admin auth event.';
  end if;
  perform public.write_audit_log(
    'auth.admin_' || lower(event_type), 'profile', auth.uid(), '{}'::jsonb
  );
end;
$$;

-- ----------------------------------------------------------------------------
-- Admin-alert fan-out.
-- ----------------------------------------------------------------------------
create or replace function public.notify_all_admins(
  notification_type public.notification_type,
  notification_title text,
  notification_body text,
  notification_data jsonb default '{}'::jsonb,
  notification_priority public.notification_priority default 'NORMAL'
)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.notifications (profile_id, type, title, body, data, priority)
  select id, notification_type, notification_title, notification_body, notification_data, notification_priority
  from public.profiles
  where role in ('ADMIN', 'SUPER_ADMIN');
$$;

create or replace function public.notify_admins_on_new_dealer()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.notify_all_admins(
    'NEW_DEALER', 'New dealer registered', new.business_name,
    jsonb_build_object('dealer_id', new.id), 'NORMAL'
  );
  return new;
end;
$$;

create trigger dealers_notify_admins_on_insert
  after insert on public.dealers
  for each row execute function public.notify_admins_on_new_dealer();

create or replace function public.notify_admins_on_showroom_submission()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status and new.status = 'PENDING_REVIEW' then
    perform public.notify_all_admins(
      'NEW_SHOWROOM', 'New showroom submitted for review', new.name,
      jsonb_build_object('showroom_id', new.id, 'dealer_id', new.dealer_id), 'NORMAL'
    );
  end if;
  return new;
end;
$$;

create trigger showrooms_notify_admins_on_submission
  after update of status on public.showrooms
  for each row execute function public.notify_admins_on_showroom_submission();

create or replace function public.notify_admins_on_vehicle_submission()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status and new.status = 'PENDING_REVIEW' then
    perform public.notify_all_admins(
      'NEW_VEHICLE_SUBMISSION', 'New vehicle submitted for review', new.title,
      jsonb_build_object('car_id', new.id), 'NORMAL'
    );
  end if;
  return new;
end;
$$;

create trigger cars_notify_admins_on_submission
  after update of status on public.cars
  for each row execute function public.notify_admins_on_vehicle_submission();

create or replace function public.notify_admins_on_new_report()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  -- CRITICAL is never reachable here: default_report_priority() (BEFORE
  -- INSERT) only ever computes LOW/NORMAL/HIGH from `reason` -- CRITICAL is
  -- exclusively an escalation outcome (validate_report_status_transition(),
  -- an UPDATE, not an INSERT), handled by the separate trigger below.
  if new.priority = 'HIGH' then
    perform public.notify_all_admins(
      'NEW_REPORT', 'High-priority report received', new.details,
      jsonb_build_object('report_id', new.id), 'HIGH'
    );
  end if;
  return new;
end;
$$;

-- Fires after default_report_priority() (BEFORE INSERT, 20260816091700) has
-- already computed new.priority, so this always sees the real value.
create trigger reports_notify_admins_on_insert
  after insert on public.reports
  for each row execute function public.notify_admins_on_new_report();

create or replace function public.notify_admins_on_report_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.priority = 'CRITICAL' and old.priority is distinct from 'CRITICAL' then
    perform public.notify_all_admins(
      'CRITICAL_REPORT', 'Critical report received', new.details,
      jsonb_build_object('report_id', new.id), 'CRITICAL'
    );
  end if;
  return new;
end;
$$;

-- Same column-scoped trigger the escalate action already relies on
-- (escalateReport() explicitly sends priority: 'CRITICAL' in its UPDATE
-- statement, even though validate_report_status_transition() would force it
-- anyway, specifically so this AFTER UPDATE OF priority trigger fires).
create trigger reports_notify_admins_on_escalation
  after update of priority on public.reports
  for each row execute function public.notify_admins_on_report_escalation();

-- ----------------------------------------------------------------------------
-- system_notifications: admin-authored broadcast content + targeting.
-- ----------------------------------------------------------------------------
create table public.system_notifications (
  id uuid primary key default gen_random_uuid(),
  title_en text not null,
  title_ar text not null,
  message_en text not null,
  message_ar text not null,
  priority public.notification_priority not null default 'NORMAL',
  audience public.notification_audience not null default 'ALL_USERS',
  target_profile_id uuid references public.profiles (id),
  target_dealer_id uuid references public.dealers (id),
  scheduled_at timestamptz,
  expires_at timestamptz,
  published_at timestamptz,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  check (btrim(title_en) <> '' and btrim(title_ar) <> ''),
  check (btrim(message_en) <> '' and btrim(message_ar) <> ''),
  check ((audience = 'SPECIFIC_USER') = (target_profile_id is not null)),
  check ((audience = 'SPECIFIC_DEALER') = (target_dealer_id is not null)),
  check (expires_at is null or scheduled_at is null or expires_at > scheduled_at)
);

comment on table public.system_notifications is
  'Admin-authored broadcast content + targeting, one row regardless of audience size -- not a per-recipient notifications row. Delivery reuses the existing notifications table via publish_system_notification(), a single set-based INSERT...SELECT per audience, not a second delivery mechanism.';

create index system_notifications_created_at_idx on public.system_notifications (created_at desc);

alter table public.system_notifications enable row level security;

create policy "system_notifications_select_admin_only"
  on public.system_notifications for select
  to authenticated
  using (public.is_admin());

create policy "system_notifications_insert_super_admin_only"
  on public.system_notifications for insert
  to authenticated
  with check (public.is_super_admin() and created_by = auth.uid());

create policy "system_notifications_update_super_admin_only"
  on public.system_notifications for update
  to authenticated
  using (public.is_super_admin())
  with check (public.is_super_admin());

create policy "system_notifications_delete_super_admin_only"
  on public.system_notifications for delete
  to authenticated
  using (public.is_super_admin() and published_at is null);

create or replace function public.audit_system_notification_created()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.write_audit_log(
    'system_notification.created', 'system_notification', new.id,
    jsonb_build_object('audience', new.audience, 'priority', new.priority)
  );
  return new;
end;
$$;

create trigger system_notifications_audit_created
  after insert on public.system_notifications
  for each row execute function public.audit_system_notification_created();

-- Publishing is a privileged action the Admin UI cannot opt out of
-- auditing (Prompt 22 §29): every successful call stamps published_at and
-- writes its own audit_logs row, unconditionally.
create or replace function public.publish_system_notification(notification_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  notif public.system_notifications;
  dealer_profile_ids uuid[];
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may publish a system notification.';
  end if;

  select * into notif from public.system_notifications where id = notification_id;
  if notif is null then
    raise exception 'System notification % not found', notification_id;
  end if;
  if notif.published_at is not null then
    raise exception 'System notification % was already published', notification_id;
  end if;

  if notif.audience = 'SPECIFIC_USER' then
    insert into public.notifications (profile_id, type, title, body, data, priority)
    select p.id, 'SYSTEM_ANNOUNCEMENT',
           case when p.preferred_locale = 'ar' then notif.title_ar else notif.title_en end,
           case when p.preferred_locale = 'ar' then notif.message_ar else notif.message_en end,
           jsonb_build_object('system_notification_id', notif.id), notif.priority
    from public.profiles p
    where p.id = notif.target_profile_id;

  elsif notif.audience = 'SPECIFIC_DEALER' then
    select array_agg(distinct team.profile_id) into dealer_profile_ids
    from (
      select owner_id as profile_id from public.dealers where id = notif.target_dealer_id
      union
      select st.profile_id
      from public.showroom_staff st
      join public.showrooms s on s.id = st.showroom_id
      where s.dealer_id = notif.target_dealer_id and st.status = 'ACTIVE'
    ) team;

    insert into public.notifications (profile_id, type, title, body, data, priority)
    select p.id, 'SYSTEM_ANNOUNCEMENT',
           case when p.preferred_locale = 'ar' then notif.title_ar else notif.title_en end,
           case when p.preferred_locale = 'ar' then notif.message_ar else notif.message_en end,
           jsonb_build_object('system_notification_id', notif.id), notif.priority
    from public.profiles p
    where p.id = any (coalesce(dealer_profile_ids, array[]::uuid[]));

  else
    insert into public.notifications (profile_id, type, title, body, data, priority)
    select p.id, 'SYSTEM_ANNOUNCEMENT',
           case when p.preferred_locale = 'ar' then notif.title_ar else notif.title_en end,
           case when p.preferred_locale = 'ar' then notif.message_ar else notif.message_en end,
           jsonb_build_object('system_notification_id', notif.id), notif.priority
    from public.profiles p
    where notif.audience = 'ALL_USERS'
       or (notif.audience = 'CUSTOMERS' and p.role = 'CUSTOMER')
       or (notif.audience = 'DEALERS' and p.role in ('DEALER_OWNER', 'DEALER_STAFF'));
  end if;

  update public.system_notifications set published_at = now() where id = notification_id;

  perform public.write_audit_log(
    'system_notification.published', 'system_notification', notif.id,
    jsonb_build_object('audience', notif.audience, 'priority', notif.priority)
  );
end;
$$;
