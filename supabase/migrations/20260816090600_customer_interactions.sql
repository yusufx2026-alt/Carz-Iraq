-- ============================================================================
-- Carz Iraq — favorites, comparisons, conversations, messages, appointments, reviews
-- ============================================================================

create table public.favorites (
  profile_id uuid not null references public.profiles (id) on delete cascade,
  car_id uuid not null references public.cars (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (profile_id, car_id)
);

create index favorites_car_id_idx on public.favorites (car_id);

create trigger favorites_refresh_car_count
  after insert or delete on public.favorites
  for each row execute function public.refresh_car_favorite_count();

-- ----------------------------------------------------------------------------
-- A named comparison group (most customers will just have one, auto-named
-- "Comparison" by the client) containing up to a handful of cars.
create table public.comparisons (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  name text not null default 'Comparison',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index comparisons_profile_id_idx on public.comparisons (profile_id);

create trigger comparisons_set_updated_at
  before update on public.comparisons
  for each row execute function public.set_updated_at();

create table public.comparison_items (
  id uuid primary key default gen_random_uuid(),
  comparison_id uuid not null references public.comparisons (id) on delete cascade,
  car_id uuid not null references public.cars (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (comparison_id, car_id)
);

create index comparison_items_comparison_id_idx on public.comparison_items (comparison_id);
create index comparison_items_car_id_idx on public.comparison_items (car_id);

-- ----------------------------------------------------------------------------

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  car_id uuid references public.cars (id) on delete set null,
  last_message_at timestamptz,
  customer_unread_count integer not null default 0 check (customer_unread_count >= 0),
  showroom_unread_count integer not null default 0 check (showroom_unread_count >= 0),
  is_archived_by_customer boolean not null default false,
  is_archived_by_showroom boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (customer_id, showroom_id, car_id)
);

create index conversations_customer_id_idx on public.conversations (customer_id);
create index conversations_showroom_id_idx on public.conversations (showroom_id);
create index conversations_last_message_at_idx on public.conversations (last_message_at desc);

create trigger conversations_set_updated_at
  before update on public.conversations
  for each row execute function public.set_updated_at();

-- A new car-specific conversation counts as an inquiry against that listing.
create or replace function public.increment_car_inquiry_count()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.car_id is not null then
    update public.cars set inquiry_count = inquiry_count + 1 where id = new.car_id;
  end if;
  return new;
end;
$$;

create trigger conversations_increment_inquiry_count
  after insert on public.conversations
  for each row execute function public.increment_car_inquiry_count();

-- ----------------------------------------------------------------------------

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  message_type public.message_type not null default 'TEXT',
  body text,
  attachment_url text,
  is_read boolean not null default false,
  read_at timestamptz,
  edited_at timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint messages_body_or_attachment check (
    coalesce(btrim(body), '') <> '' or attachment_url is not null
  )
);

comment on column public.messages.deleted_at is
  'Soft-delete ("delete for everyone"): row stays for thread continuity, client renders a tombstone. Only the sender may set this -- see prevent_message_delete_by_non_sender().';

create index messages_conversation_id_created_at_idx on public.messages (conversation_id, created_at);
create index messages_sender_id_idx on public.messages (sender_id);

create or replace function public.prevent_message_delete_by_non_sender()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.deleted_at is not null and old.deleted_at is null
     and auth.uid() is not null and auth.uid() <> new.sender_id
  then
    raise exception 'Only the sender can delete a message.';
  end if;
  return new;
end;
$$;

create trigger messages_prevent_delete_by_non_sender
  before update of deleted_at on public.messages
  for each row execute function public.prevent_message_delete_by_non_sender();

-- Keep the conversation's inbox-preview fields in sync so the conversation
-- list can sort/badge without a correlated subquery over messages.
create or replace function public.refresh_conversation_on_new_message()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  convo public.conversations;
  sender_is_customer boolean;
begin
  select * into convo from public.conversations where id = new.conversation_id;
  sender_is_customer := (new.sender_id = convo.customer_id);

  update public.conversations
  set
    last_message_at = new.created_at,
    customer_unread_count = case when sender_is_customer then customer_unread_count else customer_unread_count + 1 end,
    showroom_unread_count = case when sender_is_customer then showroom_unread_count + 1 else showroom_unread_count end
  where id = new.conversation_id;

  return new;
end;
$$;

create trigger messages_refresh_conversation
  after insert on public.messages
  for each row execute function public.refresh_conversation_on_new_message();

-- ----------------------------------------------------------------------------

create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.profiles (id) on delete cascade,
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  branch_id uuid references public.showroom_branches (id) on delete set null,
  car_id uuid references public.cars (id) on delete set null,
  appointment_type public.appointment_type not null default 'SHOWROOM_VISIT',
  status public.appointment_status not null default 'PENDING',
  requested_at timestamptz not null default now(),
  scheduled_for timestamptz not null,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  cancellation_reason text,
  notes text,
  dealer_notes text,
  handled_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.appointments is
  'Customer-requested showroom visits / test drives. Status transitions are gated by RLS only (no dedicated state-machine trigger, unlike cars.status) -- a deliberate foundation-phase scope decision, see docs/DATABASE.md.';

create index appointments_customer_id_idx on public.appointments (customer_id);
create index appointments_showroom_id_idx on public.appointments (showroom_id);
create index appointments_scheduled_for_idx on public.appointments (scheduled_for);
create index appointments_status_idx on public.appointments (status);

create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  customer_id uuid not null references public.profiles (id) on delete cascade,
  car_id uuid references public.cars (id) on delete set null,
  rating smallint not null check (rating between 1 and 5),
  title text,
  body text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (showroom_id, customer_id)
);

create index reviews_showroom_id_idx on public.reviews (showroom_id);

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row execute function public.set_updated_at();

create or replace function public.refresh_showroom_rating()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_showroom_id uuid := coalesce(new.showroom_id, old.showroom_id);
begin
  update public.showrooms s
  set
    rating_average = coalesce((
      select round(avg(r.rating)::numeric, 1)
      from public.reviews r
      where r.showroom_id = target_showroom_id and r.is_published
    ), 0),
    rating_count = (
      select count(*) from public.reviews r
      where r.showroom_id = target_showroom_id and r.is_published
    )
  where s.id = target_showroom_id;

  return null;
end;
$$;

create trigger reviews_refresh_showroom_rating
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_showroom_rating();
