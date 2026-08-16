-- ============================================================================
-- Carz Iraq — Audit log
-- ============================================================================
-- Tracks sensitive administrative actions (who did what, to what, when) for
-- accountability and moderation history. This is deliberately separate from
-- the notifications table: notifications are for the affected user's inbox
-- and are ephemeral (read/dismissed); audit_logs is an append-only record for
-- admins and is never shown to the actor/target as a notification feed.

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.audit_logs is
  'Append-only. No update/delete policy for any role -- even admins can only ever add rows, never edit history.';
comment on column public.audit_logs.action is
  'A short machine-readable verb, e.g. dealer.verified, showroom.approved, car.rejected, report.resolved.';

create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);
create index audit_logs_actor_id_idx on public.audit_logs (actor_id);
create index audit_logs_created_at_idx on public.audit_logs (created_at desc);

alter table public.audit_logs enable row level security;

create policy "audit_logs_select_admin_only"
  on public.audit_logs for select
  to authenticated
  using (public.is_admin());

-- No insert/update/delete policy for any client role: every row is written
-- by the SECURITY DEFINER trigger functions below (which bypass RLS as the
-- function owner), never directly by a client insert.

create or replace function public.write_audit_log(
  action text,
  entity_type text,
  entity_id uuid,
  metadata jsonb default '{}'::jsonb
)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), action, entity_type, entity_id, metadata);
$$;

-- ----------------------------------------------------------------------------
-- Wire it into the moderation actions that already exist, without touching
-- their original trigger functions: one AFTER trigger per event, alongside
-- the BEFORE guard triggers that validate the transition itself.
-- ----------------------------------------------------------------------------

create or replace function public.audit_dealer_verification_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.verification_status <> old.verification_status then
    perform public.write_audit_log(
      'dealer.verification_status_changed',
      'dealer',
      new.id,
      jsonb_build_object('from', old.verification_status, 'to', new.verification_status)
    );
  end if;
  return new;
end;
$$;

create trigger dealers_audit_verification_change
  after update of verification_status on public.dealers
  for each row execute function public.audit_dealer_verification_change();

create or replace function public.audit_showroom_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status <> old.status then
    perform public.write_audit_log(
      'showroom.status_changed',
      'showroom',
      new.id,
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;
  return new;
end;
$$;

create trigger showrooms_audit_status_change
  after update of status on public.showrooms
  for each row execute function public.audit_showroom_status_change();

create or replace function public.audit_car_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status <> old.status then
    perform public.write_audit_log(
      'car.status_changed',
      'car',
      new.id,
      jsonb_build_object('from', old.status, 'to', new.status, 'rejection_reason', new.rejection_reason)
    );
  end if;
  return new;
end;
$$;

create trigger cars_audit_status_change
  after update of status on public.cars
  for each row execute function public.audit_car_status_change();

create or replace function public.audit_report_resolution()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status <> old.status and new.status in ('RESOLVED', 'DISMISSED') then
    perform public.write_audit_log(
      'report.resolved',
      'report',
      new.id,
      jsonb_build_object('status', new.status, 'resolution_notes', new.resolution_notes)
    );
  end if;
  return new;
end;
$$;

create trigger reports_audit_resolution
  after update of status on public.reports
  for each row execute function public.audit_report_resolution();

create or replace function public.audit_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role <> old.role then
    perform public.write_audit_log(
      'profile.role_changed',
      'profile',
      new.id,
      jsonb_build_object('from', old.role, 'to', new.role)
    );
  end if;
  if new.status <> old.status then
    perform public.write_audit_log(
      'profile.status_changed',
      'profile',
      new.id,
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;
  return new;
end;
$$;

create trigger profiles_audit_role_or_status_change
  after update of role, status on public.profiles
  for each row execute function public.audit_profile_role_change();
