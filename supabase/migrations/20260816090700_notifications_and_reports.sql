-- ============================================================================
-- Carz Iraq — notifications & reports
-- ============================================================================

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  type public.notification_type not null,
  title text not null,
  body text,
  data jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.notifications is
  'Never insertable by end users via RLS -- created server-side (triggers or Edge Functions) so a client cannot forge notifications into someone else''s feed.';
comment on column public.notifications.data is
  'Deep-link payload, e.g. {"conversation_id": "..."} or {"car_id": "..."}, shape depends on type.';

create index notifications_profile_id_created_at_idx on public.notifications (profile_id, created_at desc);
create index notifications_unread_idx on public.notifications (profile_id) where not is_read;

-- Reusable helper for server-side code (triggers, Edge Functions) to create a
-- notification without every call site re-typing the insert.
create or replace function public.create_notification(
  target_profile_id uuid,
  notification_type public.notification_type,
  notification_title text,
  notification_body text default null,
  notification_data jsonb default '{}'::jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  new_id uuid;
begin
  insert into public.notifications (profile_id, type, title, body, data)
  values (target_profile_id, notification_type, notification_title, notification_body, notification_data)
  returning id into new_id;
  return new_id;
end;
$$;

-- Notify the recipient whenever a new chat message arrives.
create or replace function public.notify_on_new_message()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  convo public.conversations;
  recipient_id uuid;
begin
  select * into convo from public.conversations where id = new.conversation_id;

  if new.sender_id = convo.customer_id then
    -- Customer sent it: notify every active staff member + the owner.
    insert into public.notifications (profile_id, type, title, data)
    select st.profile_id, 'MESSAGE', 'New message', jsonb_build_object('conversation_id', new.conversation_id)
    from public.showroom_staff st
    where st.showroom_id = convo.showroom_id and st.status = 'ACTIVE';

    insert into public.notifications (profile_id, type, title, data)
    select d.owner_id, 'MESSAGE', 'New message', jsonb_build_object('conversation_id', new.conversation_id)
    from public.showrooms s join public.dealers d on d.id = s.dealer_id
    where s.id = convo.showroom_id;
  else
    recipient_id := convo.customer_id;
    perform public.create_notification(
      recipient_id, 'MESSAGE', 'New message', null,
      jsonb_build_object('conversation_id', new.conversation_id)
    );
  end if;

  return new;
end;
$$;

create trigger messages_notify_recipient
  after insert on public.messages
  for each row execute function public.notify_on_new_message();

-- Notify the dealer/showroom when their listing's review status changes.
create or replace function public.notify_on_car_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status and new.status in ('APPROVED', 'REJECTED', 'PUBLISHED') then
    perform public.create_notification(
      new.created_by, 'LISTING_STATUS',
      case new.status
        when 'APPROVED' then 'Listing approved'
        when 'REJECTED' then 'Listing rejected'
        else 'Listing published'
      end,
      new.rejection_reason,
      jsonb_build_object('car_id', new.id)
    );
  end if;
  return new;
end;
$$;

create trigger cars_notify_status_change
  after update of status on public.cars
  for each row execute function public.notify_on_car_status_change();

-- ----------------------------------------------------------------------------

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type public.report_target_type not null,
  target_id uuid not null,
  reason public.report_reason not null,
  details text,
  status public.report_status not null default 'OPEN',
  resolved_by uuid references public.profiles (id),
  resolution_notes text,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.reports is
  'target_id is polymorphic (points at cars/showrooms/reviews/profiles depending on target_type) so it is intentionally not a foreign key; integrity is enforced at the application layer.';

create index reports_status_idx on public.reports (status);
create index reports_target_idx on public.reports (target_type, target_id);
