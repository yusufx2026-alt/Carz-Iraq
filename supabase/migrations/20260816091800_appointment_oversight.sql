-- ============================================================================
-- Carz Iraq — Appointment Management & Scheduling Oversight (Super Admin)
-- ============================================================================
-- The `appointments` table, its two enums, and RLS already existed from the
-- original foundation (20260816090600_customer_interactions.sql /
-- 20260816091000_rls_policies.sql) -- built with status transitions
-- deliberately left "gated by RLS only... the same trigger-based pattern
-- can be added if a future phase needs a stricter allow-list" (that
-- migration's own table comment). Prompt 21 is that phase: a real
-- state-machine trigger, richer cancellation bookkeeping, and the audit/
-- notification coverage every other lifecycle in this schema already has.
-- Extends the existing table additively, per "do not create a second
-- appointment system":
--
--   - appointment_status gains RESCHEDULED and NO_SHOW. The existing
--     DECLINED value is kept -- Prompt 21's own status list doesn't mention
--     it, but it's a legitimate, non-conflicting state: a dealer declining a
--     request is a different fact than a cancellation after the fact.
--   - appointment_type gains CONSULTATION. SHOWROOM_VISIT keeps its
--     existing name and is simply labeled "Vehicle Viewing" in the Admin UI
--     (a display-label choice, not a schema rename -- the underlying
--     concept hasn't changed).
--   - cancellation_reason is renamed to customer_cancel_reason (nothing in
--     the codebase referenced the old name -- no booking UI exists yet to
--     have used it), and dealer_cancel_reason/admin_cancel_reason/
--     cancelled_by are added, per §18's explicit "keep them separate."
--   - original_scheduled_for is added, stamped once on insert and never
--     touched again, so a reschedule can never overwrite the first-ever
--     requested time (§20). The full reschedule/status history is exposed
--     through audit_logs -- the same pattern every other lifecycle in this
--     schema uses, rather than a new dedicated history table.

alter type public.appointment_status add value if not exists 'RESCHEDULED';
alter type public.appointment_status add value if not exists 'NO_SHOW';
alter type public.appointment_type add value if not exists 'CONSULTATION';

alter table public.appointments rename column cancellation_reason to customer_cancel_reason;
alter table public.appointments add column dealer_cancel_reason text;
alter table public.appointments add column admin_cancel_reason text;
alter table public.appointments add column cancelled_by uuid references public.profiles (id);
alter table public.appointments add column original_scheduled_for timestamptz;

comment on column public.appointments.original_scheduled_for is
  'Stamped once on insert to new.scheduled_for and never updated again -- the immutable "originally requested" time, even after any number of reschedules change scheduled_for itself.';

-- Backfill for any row that predates this migration (none should exist yet
-- in a real deployment, but keep this correct regardless).
update public.appointments set original_scheduled_for = scheduled_for where original_scheduled_for is null;

alter table public.appointments alter column original_scheduled_for set not null;

create or replace function public.stamp_appointment_original_scheduled_for()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  new.original_scheduled_for := new.scheduled_for;
  return new;
end;
$$;

create trigger appointments_stamp_original_scheduled_for
  before insert on public.appointments
  for each row execute function public.stamp_appointment_original_scheduled_for();

-- ----------------------------------------------------------------------------
-- Status transition validation. Unlike reports (100% admin-gated by RLS),
-- appointments_update already legitimately allows the customer and the
-- showroom too -- this trigger keeps the state machine sane for whichever
-- of them is calling, it doesn't add a "who may call at all" restriction.
-- ----------------------------------------------------------------------------
create or replace function public.validate_appointment_status_transition()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_is_admin boolean;
  transition_allowed boolean;
begin
  select auth.uid() is null or exists (
    select 1 from public.profiles where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  ) into caller_is_admin;

  if new.status is distinct from old.status then
    transition_allowed := (old.status, new.status) in (
      ('PENDING', 'CONFIRMED'),
      ('PENDING', 'DECLINED'),
      ('PENDING', 'CANCELLED'),
      ('CONFIRMED', 'RESCHEDULED'),
      ('CONFIRMED', 'CANCELLED'),
      ('CONFIRMED', 'COMPLETED'),
      ('CONFIRMED', 'NO_SHOW'),
      ('RESCHEDULED', 'CONFIRMED'),
      ('RESCHEDULED', 'CANCELLED'),
      ('RESCHEDULED', 'DECLINED')
    );

    if not transition_allowed and not caller_is_admin then
      raise exception 'Invalid appointment status transition: % -> %', old.status, new.status;
    end if;

    -- Absolute, not admin-bypassable: a no-show can't be recorded for an
    -- appointment that hasn't happened yet, regardless of who's asking (§19).
    if new.status = 'NO_SHOW' and (old.status <> 'CONFIRMED' or old.scheduled_for > now()) then
      raise exception 'A no-show can only be marked for a confirmed appointment after its scheduled time.';
    end if;

    if new.status = 'RESCHEDULED' and new.scheduled_for is not distinct from old.scheduled_for then
      raise exception 'Rescheduling requires a new scheduled_for time.';
    end if;

    if new.status = 'CANCELLED' then
      if (new.customer_cancel_reason is null or btrim(new.customer_cancel_reason) = '')
         and (new.dealer_cancel_reason is null or btrim(new.dealer_cancel_reason) = '')
         and (new.admin_cancel_reason is null or btrim(new.admin_cancel_reason) = '') then
        raise exception 'A cancellation reason is required.';
      end if;
      new.cancelled_by := auth.uid();
      new.cancelled_at := now();
    end if;

    if new.status = 'CONFIRMED' and old.status = 'PENDING' then
      new.confirmed_at := now();
    end if;
  end if;

  -- Cancel-reason column integrity: each column can only be set by the
  -- party it claims to represent, so e.g. a customer can't forge an
  -- admin_cancel_reason to make their own cancellation look official.
  if new.admin_cancel_reason is distinct from old.admin_cancel_reason
     and new.admin_cancel_reason is not null and not caller_is_admin then
    raise exception 'Only an admin can set admin_cancel_reason.';
  end if;
  if new.dealer_cancel_reason is distinct from old.dealer_cancel_reason
     and new.dealer_cancel_reason is not null
     and not public.is_showroom_member(new.showroom_id) and not caller_is_admin then
    raise exception 'Only a showroom member can set dealer_cancel_reason.';
  end if;
  if new.customer_cancel_reason is distinct from old.customer_cancel_reason
     and new.customer_cancel_reason is not null
     and auth.uid() is distinct from new.customer_id and not caller_is_admin then
    raise exception 'Only the customer can set customer_cancel_reason.';
  end if;

  return new;
end;
$$;

create trigger appointments_validate_status_transition
  before update on public.appointments
  for each row execute function public.validate_appointment_status_transition();

-- ----------------------------------------------------------------------------
-- Audit logging: status changes and reschedules both get a row, so the full
-- "Original -> Proposed -> Final" history (§20) is reconstructable by
-- reading every appointment.rescheduled entry for a given appointment.
-- ----------------------------------------------------------------------------
create or replace function public.audit_appointment_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status <> old.status then
    perform public.write_audit_log(
      'appointment.status_changed', 'appointment', new.id,
      jsonb_build_object('from', old.status, 'to', new.status)
    );
  end if;
  if new.scheduled_for <> old.scheduled_for then
    perform public.write_audit_log(
      'appointment.rescheduled', 'appointment', new.id,
      jsonb_build_object('from', old.scheduled_for, 'to', new.scheduled_for)
    );
  end if;
  return new;
end;
$$;

create trigger appointments_audit_change
  after update of status, scheduled_for on public.appointments
  for each row execute function public.audit_appointment_change();

-- ----------------------------------------------------------------------------
-- Notifications. The reason surfaced to the customer is deliberately the
-- cancellation reason itself (§17/§32's own worked example shows exactly
-- this: "Reason: Showroom temporarily unavailable") -- unlike a Report's
-- internal notes, a cancellation reason is the customer-facing explanation
-- by definition, not private investigation material.
-- ----------------------------------------------------------------------------
create or replace function public.notify_on_appointment_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dealer_owner_id uuid;
  notification_title text;
  notification_body text;
begin
  if new.status is distinct from old.status
     and new.status in ('CONFIRMED', 'DECLINED', 'CANCELLED', 'RESCHEDULED', 'NO_SHOW') then
    notification_title := case new.status
      when 'CONFIRMED' then 'Appointment confirmed'
      when 'DECLINED' then 'Appointment declined'
      when 'CANCELLED' then 'Appointment cancelled'
      when 'RESCHEDULED' then 'Appointment rescheduled'
      else 'Appointment marked as no-show'
    end;
    notification_body := coalesce(new.admin_cancel_reason, new.dealer_cancel_reason, new.customer_cancel_reason);

    perform public.create_notification(
      new.customer_id, 'APPOINTMENT', notification_title, notification_body,
      jsonb_build_object('appointment_id', new.id)
    );

    if new.status in ('CANCELLED', 'RESCHEDULED') then
      select owner_id into dealer_owner_id from public.dealers
        where id = (select dealer_id from public.showrooms where id = new.showroom_id);
      if dealer_owner_id is not null and dealer_owner_id is distinct from auth.uid() then
        perform public.create_notification(
          dealer_owner_id, 'APPOINTMENT', notification_title, notification_body,
          jsonb_build_object('appointment_id', new.id)
        );
      end if;
    end if;
  end if;
  return new;
end;
$$;

create trigger appointments_notify_status_change
  after update of status on public.appointments
  for each row execute function public.notify_on_appointment_status_change();
