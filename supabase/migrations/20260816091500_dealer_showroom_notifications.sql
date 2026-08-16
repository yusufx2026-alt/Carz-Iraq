-- ============================================================================
-- Carz Iraq — Dealer verification & showroom status notifications
-- ============================================================================
-- Same pattern as notify_on_car_status_change() (20260816090700): the
-- Admin desktop app's dealer/showroom approve/reject/suspend actions
-- (Prompt 18) need to reach the dealer, and per-listing notification
-- creation belongs next to the table it watches, not duplicated into the
-- client. Both use the existing notification_type enum values ('VERIFICATION'
-- for dealer verification, 'SYSTEM' for showroom status since it's a
-- distinct-but-related concept without its own enum value) rather than
-- widening the enum for two narrowly-scoped events.

create or replace function public.notify_on_dealer_verification_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.verification_status is distinct from old.verification_status
     and new.verification_status in ('APPROVED', 'REJECTED', 'SUSPENDED')
  then
    perform public.create_notification(
      new.owner_id, 'VERIFICATION',
      case new.verification_status
        when 'APPROVED' then 'Dealer account verified'
        when 'REJECTED' then 'Dealer verification rejected'
        else 'Dealer account suspended'
      end,
      new.verification_notes,
      jsonb_build_object('dealer_id', new.id)
    );
  end if;
  return new;
end;
$$;

create trigger dealers_notify_verification_change
  after update of verification_status on public.dealers
  for each row execute function public.notify_on_dealer_verification_change();

-- ----------------------------------------------------------------------------

create or replace function public.notify_on_showroom_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  dealer_owner_id uuid;
begin
  if new.status is distinct from old.status and new.status in ('APPROVED', 'REJECTED', 'SUSPENDED') then
    select owner_id into dealer_owner_id from public.dealers where id = new.dealer_id;

    perform public.create_notification(
      dealer_owner_id, 'SYSTEM',
      case new.status
        when 'APPROVED' then 'Showroom approved'
        when 'REJECTED' then 'Showroom rejected'
        else 'Showroom suspended'
      end,
      null,
      jsonb_build_object('showroom_id', new.id)
    );
  end if;
  return new;
end;
$$;

create trigger showrooms_notify_status_change
  after update of status on public.showrooms
  for each row execute function public.notify_on_showroom_status_change();
