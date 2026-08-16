-- ============================================================================
-- Carz Iraq — dealers, showrooms, branches & staff
-- ============================================================================

create table public.dealers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  business_name text not null,
  business_registration_number text,
  tax_number text,
  verification_status public.dealer_verification_status not null default 'PENDING',
  verification_notes text,
  verified_by uuid references public.profiles (id),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint dealers_business_name_not_blank check (btrim(business_name) <> '')
);

comment on table public.dealers is
  'The legal/business entity behind a DEALER_OWNER profile. One dealer can operate multiple showrooms.';

create index dealers_owner_id_idx on public.dealers (owner_id);
create index dealers_verification_status_idx on public.dealers (verification_status);

create trigger dealers_set_updated_at
  before update on public.dealers
  for each row execute function public.set_updated_at();

-- Only an admin may move a dealer in or out of an approved verification state.
-- See prevent_role_self_escalation() for why a NULL auth.uid() is trusted.
create or replace function public.prevent_dealer_verification_self_approval()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.verification_status <> old.verification_status and auth.uid() is not null then
    if not exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
    ) then
      raise exception 'Only an admin can change a dealer verification status.';
    end if;
  end if;
  return new;
end;
$$;

create trigger dealers_prevent_verification_self_approval
  before update of verification_status on public.dealers
  for each row execute function public.prevent_dealer_verification_self_approval();

-- ----------------------------------------------------------------------------

create table public.showrooms (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers (id) on delete cascade,
  name text not null,
  slug text not null unique,
  description text,
  logo_url text,
  cover_image_url text,
  status public.showroom_status not null default 'DRAFT',
  phone text,
  whatsapp_number text,
  email text,
  rating_average numeric(2, 1) not null default 0 check (rating_average between 0 and 5),
  rating_count integer not null default 0 check (rating_count >= 0),
  is_featured boolean not null default false,
  approved_by uuid references public.profiles (id),
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint showrooms_name_not_blank check (btrim(name) <> ''),
  constraint showrooms_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

comment on table public.showrooms is
  'A dealer''s public storefront/brand. Physical locations live in showroom_branches.';
comment on column public.showrooms.rating_average is
  'Denormalized cache of reviews.rating, kept in sync by refresh_showroom_rating().';

create index showrooms_dealer_id_idx on public.showrooms (dealer_id);
create index showrooms_status_idx on public.showrooms (status);

create trigger showrooms_set_updated_at
  before update on public.showrooms
  for each row execute function public.set_updated_at();

create or replace function public.prevent_showroom_status_self_approval()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status <> old.status
     and new.status in ('APPROVED', 'REJECTED', 'SUSPENDED')
     and auth.uid() is not null
     and not exists (
       select 1 from public.profiles
       where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
     )
  then
    raise exception 'Only an admin can approve, reject, or suspend a showroom.';
  end if;
  return new;
end;
$$;

create trigger showrooms_prevent_status_self_approval
  before update of status on public.showrooms
  for each row execute function public.prevent_showroom_status_self_approval();

-- ----------------------------------------------------------------------------

create table public.showroom_branches (
  id uuid primary key default gen_random_uuid(),
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  name text not null,
  is_primary boolean not null default false,
  governorate public.iraq_governorate not null,
  address_line text not null,
  latitude numeric(9, 6),
  longitude numeric(9, 6),
  phone text,
  working_hours jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.showroom_branches.working_hours is
  'Per-day open/close times, e.g. {"sun": {"open": "09:00", "close": "18:00"}, "fri": null}.';

create index showroom_branches_showroom_id_idx on public.showroom_branches (showroom_id);
create index showroom_branches_governorate_idx on public.showroom_branches (governorate);
-- At most one primary branch per showroom.
create unique index showroom_branches_one_primary_idx
  on public.showroom_branches (showroom_id)
  where is_primary;

create trigger showroom_branches_set_updated_at
  before update on public.showroom_branches
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------

create table public.showroom_staff (
  id uuid primary key default gen_random_uuid(),
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  staff_role public.staff_role not null default 'SALES_AGENT',
  status public.staff_status not null default 'INVITED',
  invited_by uuid references public.profiles (id),
  invited_at timestamptz not null default now(),
  joined_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (showroom_id, profile_id)
);

comment on table public.showroom_staff is
  'Membership of a profile in a showroom''s team. A profile with role=DEALER_STAFF still needs a row here to be scoped to a specific showroom.';

create index showroom_staff_showroom_id_idx on public.showroom_staff (showroom_id);
create index showroom_staff_profile_id_idx on public.showroom_staff (profile_id);

create trigger showroom_staff_set_updated_at
  before update on public.showroom_staff
  for each row execute function public.set_updated_at();
