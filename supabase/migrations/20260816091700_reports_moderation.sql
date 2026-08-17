-- ============================================================================
-- Carz Iraq — Reports & Moderation (Super Admin)
-- ============================================================================
-- The `reports` table, its three enums, RLS, and a narrow resolution-only
-- audit trigger already existed from the original foundation migrations
-- (20260816090100_enums.sql, 20260816090700_notifications_and_reports.sql,
-- 20260816091200_audit_logs.sql) -- built ahead of any UI that used them.
-- Prompt 20 needs a real triage workflow on top: priority, assignment, a
-- richer status lifecycle, internal notes, and full audit/notification
-- coverage. This migration extends that existing foundation additively
-- rather than replacing it, per "do not redesign existing architecture":
--
--   - report_target_type: CAR_LISTING is renamed to VEHICLE (nothing else in
--     the codebase referenced the old label yet -- a safe rename that aligns
--     with the "vehicle"/listing terminology Prompt 19 already standardized
--     on) and DEALER/MESSAGE/APPOINTMENT/OTHER are added.
--   - report_status: DISMISSED is renamed to REJECTED (matching Prompt 20's
--     terminology throughout -- again nothing else referenced the old
--     label), and INVESTIGATING/ESCALATED/REOPENED are added.
--   - report_reason gets 9 new values covering the vehicle/dealer/message
--     reason categories Prompt 20 §5 lists. The enum stays one flat closed
--     vocabulary at the database level (Postgres enums cannot be partitioned
--     per target type); "Create a centralized reason configuration" is
--     satisfied at the client layer instead (admin/src/constants/
--     reportReasons.ts maps target type -> allowed reasons), the same
--     division of responsibility RLS/triggers vs. client already uses
--     everywhere else in this schema.
--   - priority/assigned_to/updated_at are new columns; report_notes is a new
--     admin-only append-only table for internal investigation notes.

-- ----------------------------------------------------------------------------
-- 1. Enum renames + additions
-- ----------------------------------------------------------------------------
alter type public.report_target_type rename value 'CAR_LISTING' to 'VEHICLE';
alter type public.report_target_type add value if not exists 'DEALER';
alter type public.report_target_type add value if not exists 'MESSAGE';
alter type public.report_target_type add value if not exists 'APPOINTMENT';
alter type public.report_target_type add value if not exists 'OTHER';

alter type public.report_reason add value if not exists 'INCORRECT_INFORMATION';
alter type public.report_reason add value if not exists 'FAKE_LISTING';
alter type public.report_reason add value if not exists 'WRONG_PRICE';
alter type public.report_reason add value if not exists 'SUSPICIOUS_ACTIVITY';
alter type public.report_reason add value if not exists 'HARASSMENT';
alter type public.report_reason add value if not exists 'UNAUTHORIZED_ACTIVITY';
alter type public.report_reason add value if not exists 'FAKE_BUSINESS';
alter type public.report_reason add value if not exists 'POOR_CONDUCT';
alter type public.report_reason add value if not exists 'SCAM';

alter type public.report_status rename value 'DISMISSED' to 'REJECTED';
alter type public.report_status add value if not exists 'INVESTIGATING';
alter type public.report_status add value if not exists 'ESCALATED';
alter type public.report_status add value if not exists 'REOPENED';

create type public.report_priority as enum ('LOW', 'NORMAL', 'HIGH', 'CRITICAL');

-- ----------------------------------------------------------------------------
-- 2. New columns
-- ----------------------------------------------------------------------------
alter table public.reports add column priority public.report_priority not null default 'NORMAL';
alter table public.reports add column assigned_to uuid references public.profiles (id);
alter table public.reports add column updated_at timestamptz not null default now();

create index reports_priority_idx on public.reports (priority);
create index reports_assigned_to_idx on public.reports (assigned_to);

create trigger reports_set_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 3. Duplicate report prevention (§9): at most one still-open report per
-- (reporter, target, reason) -- a partial unique index rather than a trigger,
-- so it's enforced unconditionally and cheaply. Once a prior report resolves
-- or is rejected, the reporter can file a fresh one on the same target/reason
-- (status naturally falls outside the index's WHERE clause).
-- ----------------------------------------------------------------------------
create unique index reports_no_duplicate_open_idx
  on public.reports (reporter_id, target_type, target_id, reason)
  where status not in ('RESOLVED', 'REJECTED');

-- ----------------------------------------------------------------------------
-- 4. Default priority, computed server-side from reason at creation time
-- (§16's worked examples as code) -- a reporter cannot self-declare urgency
-- by whatever priority they might try to send.
-- ----------------------------------------------------------------------------
create or replace function public.default_report_priority()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.priority := case
    when new.reason in ('FRAUD', 'FAKE_LISTING', 'SCAM', 'HARASSMENT', 'UNAUTHORIZED_ACTIVITY', 'SUSPICIOUS_ACTIVITY')
      then 'HIGH'
    else 'NORMAL'
  end::public.report_priority;
  return new;
end;
$$;

create trigger reports_default_priority
  before insert on public.reports
  for each row execute function public.default_report_priority();

-- ----------------------------------------------------------------------------
-- 5. Status transition validation (§2, §22). Every UPDATE on `reports` is
-- already restricted to admins by the existing reports_update_admin_only RLS
-- policy (or a trusted direct-database context) -- unlike cars/dealers/
-- showrooms, this trigger has no "block the non-admin caller" role to play;
-- its only job is keeping the state machine's edges sane even for an admin.
-- ----------------------------------------------------------------------------
create or replace function public.validate_report_status_transition()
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

  transition_allowed := (old.status, new.status) in (
    ('OPEN', 'UNDER_REVIEW'),
    ('UNDER_REVIEW', 'INVESTIGATING'),
    ('UNDER_REVIEW', 'REJECTED'),
    ('INVESTIGATING', 'RESOLVED'),
    ('INVESTIGATING', 'REJECTED'),
    ('INVESTIGATING', 'ESCALATED'),
    ('ESCALATED', 'RESOLVED'),
    ('ESCALATED', 'REJECTED'),
    ('RESOLVED', 'REOPENED'),
    ('REJECTED', 'REOPENED'),
    ('REOPENED', 'UNDER_REVIEW')
  );

  if not transition_allowed then
    raise exception 'Invalid report status transition: % -> %', old.status, new.status;
  end if;

  if new.status in ('RESOLVED', 'REJECTED', 'ESCALATED')
     and (new.resolution_notes is null or btrim(new.resolution_notes) = '') then
    raise exception 'A resolution note is required to resolve, reject, or escalate a report.';
  end if;

  if new.status = 'ESCALATED' then
    new.priority := 'CRITICAL';
  end if;

  if new.status in ('RESOLVED', 'REJECTED') then
    new.resolved_by := auth.uid();
    new.resolved_at := now();
  elsif new.status = 'REOPENED' then
    new.resolved_by := null;
    new.resolved_at := null;
    new.resolution_notes := null;
  end if;

  return new;
end;
$$;

create trigger reports_validate_status_transition
  before update of status on public.reports
  for each row execute function public.validate_report_status_transition();

-- ----------------------------------------------------------------------------
-- 6. Internal investigation notes (§26) -- admin-only, append-only, and
-- never exposed to the reporter or the reported party through any policy.
-- ----------------------------------------------------------------------------
create table public.report_notes (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports (id) on delete cascade,
  author_id uuid not null references public.profiles (id),
  note text not null,
  created_at timestamptz not null default now(),
  constraint report_notes_note_not_blank check (btrim(note) <> '')
);

comment on table public.report_notes is
  'Internal admin-only investigation notes on a report. Admin-only RLS, append-only (no update/delete policy for any role) -- same immutability convention as audit_logs.';

create index report_notes_report_id_idx on public.report_notes (report_id);

alter table public.report_notes enable row level security;

create policy "report_notes_select_admin_only"
  on public.report_notes for select
  to authenticated
  using (public.is_admin());

create policy "report_notes_insert_admin_only"
  on public.report_notes for insert
  to authenticated
  with check (public.is_admin() and author_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 7. Audit logging (§28). audit_report_resolution() already exists but only
-- fired on the narrower RESOLVED/DISMISSED case -- widen it to log every
-- status change (matching audit_car_status_change()'s generic pattern), and
-- add assignment/priority/note-added coverage alongside it.
-- ----------------------------------------------------------------------------
create or replace function public.audit_report_resolution()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status <> old.status then
    perform public.write_audit_log(
      'report.status_changed',
      'report',
      new.id,
      jsonb_build_object('from', old.status, 'to', new.status, 'resolution_notes', new.resolution_notes)
    );
  end if;
  return new;
end;
$$;

create or replace function public.audit_report_assignment_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.assigned_to is distinct from old.assigned_to then
    perform public.write_audit_log(
      'report.assigned', 'report', new.id, jsonb_build_object('assigned_to', new.assigned_to)
    );
  end if;
  return new;
end;
$$;

create trigger reports_audit_assignment_change
  after update of assigned_to on public.reports
  for each row execute function public.audit_report_assignment_change();

create or replace function public.audit_report_priority_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.priority <> old.priority then
    perform public.write_audit_log(
      'report.priority_changed', 'report', new.id,
      jsonb_build_object('from', old.priority, 'to', new.priority)
    );
  end if;
  return new;
end;
$$;

create trigger reports_audit_priority_change
  after update of priority on public.reports
  for each row execute function public.audit_report_priority_change();

create or replace function public.audit_report_note_added()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.write_audit_log('report.note_added', 'report', new.report_id, '{}'::jsonb);
  return new;
end;
$$;

create trigger report_notes_audit_added
  after insert on public.report_notes
  for each row execute function public.audit_report_note_added();

-- ----------------------------------------------------------------------------
-- 8. Notifications (§33-34). Reporter-facing ones carry status only, never
-- resolution_notes/internal notes/admin identity. Admin-facing coverage is
-- deliberately narrow -- see docs/ARCHITECTURE.md for what's deferred.
-- ----------------------------------------------------------------------------
create or replace function public.notify_on_report_created()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  perform public.create_notification(
    new.reporter_id, 'REPORT_UPDATE', 'Report received',
    'Thank you. Our team will review this report.',
    jsonb_build_object('report_id', new.id)
  );
  return new;
end;
$$;

create trigger reports_notify_created
  after insert on public.reports
  for each row execute function public.notify_on_report_created();

create or replace function public.notify_on_report_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status and new.status in ('RESOLVED', 'REJECTED') then
    perform public.create_notification(
      new.reporter_id, 'REPORT_UPDATE', 'Report reviewed',
      case new.status
        when 'RESOLVED' then 'Your report has been reviewed and resolved.'
        else 'Your report has been reviewed. No further action was taken.'
      end,
      jsonb_build_object('report_id', new.id, 'status', new.status)
    );
  end if;
  return new;
end;
$$;

create trigger reports_notify_status_change
  after update of status on public.reports
  for each row execute function public.notify_on_report_status_change();

create or replace function public.notify_on_report_assignment()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.assigned_to is distinct from old.assigned_to and new.assigned_to is not null then
    perform public.create_notification(
      new.assigned_to, 'SYSTEM', 'Report assigned to you', null,
      jsonb_build_object('report_id', new.id)
    );
  end if;
  return new;
end;
$$;

create trigger reports_notify_assignment
  after update of assigned_to on public.reports
  for each row execute function public.notify_on_report_assignment();
