-- ============================================================================
-- Carz Iraq — car listings, media & the listing lifecycle state machine
-- ============================================================================

create table public.cars (
  id uuid primary key default gen_random_uuid(),
  showroom_id uuid not null references public.showrooms (id) on delete cascade,
  branch_id uuid references public.showroom_branches (id) on delete set null,
  created_by uuid not null references public.profiles (id),
  variant_id uuid references public.car_variants (id) on delete set null,
  -- brand_id/model_id are denormalized off variant_id -> models -> brands so
  -- the primary search/filter path (by brand, by model) never needs a 3-way
  -- join, and so a listing can exist even when its exact variant isn't yet
  -- in the catalog. Kept consistent by the application/service layer.
  brand_id uuid not null references public.brands (id),
  model_id uuid not null references public.models (id),
  title text not null,
  description text,
  condition public.condition_type not null default 'USED',
  year integer not null check (year between 1980 and 2100),
  mileage_km integer not null default 0 check (mileage_km >= 0),
  price_amount numeric(14, 2) not null check (price_amount >= 0),
  price_currency public.currency_code not null default 'IQD',
  is_price_negotiable boolean not null default true,
  exterior_color text,
  interior_color text,
  vin text unique,
  fuel_type public.fuel_type,
  transmission public.transmission_type,
  drivetrain public.drivetrain_type,
  body_type public.body_type,
  status public.listing_status not null default 'DRAFT',
  rejection_reason text,
  reviewed_by uuid references public.profiles (id),
  reviewed_at timestamptz,
  published_at timestamptz,
  sold_at timestamptz,
  view_count integer not null default 0 check (view_count >= 0),
  inquiry_count integer not null default 0 check (inquiry_count >= 0),
  favorite_count integer not null default 0 check (favorite_count >= 0),
  is_featured boolean not null default false,
  search_vector tsvector generated always as (
    setweight(to_tsvector('simple', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(description, '')), 'B')
  ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cars_title_not_blank check (btrim(title) <> '')
);

comment on table public.cars is
  'A vehicle listing published by a showroom. See status for the moderation/lifecycle state machine enforced by validate_car_status_transition().';
comment on column public.cars.brand_id is
  'Denormalized from variant_id for fast filtering; see table comment.';

create index cars_showroom_id_idx on public.cars (showroom_id);
create index cars_status_idx on public.cars (status);
create index cars_brand_model_idx on public.cars (brand_id, model_id);
create index cars_price_idx on public.cars (price_amount);
create index cars_year_idx on public.cars (year);
create index cars_created_at_idx on public.cars (created_at desc);
create index cars_search_vector_idx on public.cars using gin (search_vector);
-- Common storefront query: published/reserved/sold cars for a showroom, newest first.
create index cars_public_listing_idx on public.cars (status, created_at desc);

create trigger cars_set_updated_at
  before update on public.cars
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- Lifecycle state machine
-- ----------------------------------------------------------------------------
-- DRAFT -> PENDING_REVIEW -> APPROVED -> PUBLISHED -> RESERVED -> SOLD -> ARCHIVED
-- with REJECTED/withdrawal/relist branches. Full diagram in docs/DATABASE.md.
-- This trigger is the single source of truth for which edges exist; RLS
-- separately controls who may UPDATE a row at all, and this adds the extra
-- rule that APPROVED/REJECTED specifically require an admin regardless.
create or replace function public.validate_car_status_transition()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_is_admin boolean;
  transition_allowed boolean;
begin
  if new.status = old.status then
    return new;
  end if;

  -- NULL auth.uid() means a trusted direct-database context (migration, SQL
  -- editor, service-role Edge Function) rather than an end-user request;
  -- treat it as admin-equivalent rather than locking the table out of every
  -- transition. See prevent_role_self_escalation() for the full rationale.
  select auth.uid() is null or exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  ) into caller_is_admin;

  transition_allowed := (old.status, new.status) in (
    ('DRAFT', 'PENDING_REVIEW'),
    ('DRAFT', 'ARCHIVED'),
    ('PENDING_REVIEW', 'APPROVED'),
    ('PENDING_REVIEW', 'REJECTED'),
    ('PENDING_REVIEW', 'DRAFT'),
    ('APPROVED', 'PUBLISHED'),
    ('APPROVED', 'ARCHIVED'),
    ('REJECTED', 'DRAFT'),
    ('PUBLISHED', 'RESERVED'),
    ('PUBLISHED', 'SOLD'),
    ('PUBLISHED', 'ARCHIVED'),
    ('RESERVED', 'PUBLISHED'),
    ('RESERVED', 'SOLD'),
    ('RESERVED', 'ARCHIVED'),
    ('SOLD', 'ARCHIVED'),
    ('ARCHIVED', 'DRAFT')
  );

  if not transition_allowed and not caller_is_admin then
    raise exception 'Invalid listing status transition: % -> %', old.status, new.status;
  end if;

  if old.status = 'PENDING_REVIEW' and new.status in ('APPROVED', 'REJECTED') and not caller_is_admin then
    raise exception 'Only an admin can approve or reject a listing.';
  end if;

  if new.status = 'PUBLISHED' and old.status = 'APPROVED' then
    new.published_at := now();
  end if;

  if new.status = 'SOLD' then
    new.sold_at := now();
  end if;

  if new.status in ('APPROVED', 'REJECTED') then
    new.reviewed_by := auth.uid();
    new.reviewed_at := now();
  else
    new.rejection_reason := case when new.status = 'REJECTED' then new.rejection_reason else null end;
  end if;

  return new;
end;
$$;

create trigger cars_validate_status_transition
  before update of status on public.cars
  for each row execute function public.validate_car_status_transition();

-- Public view-count increments go through this RPC (not a direct client
-- UPDATE) so we don't need a broad "anyone can write to cars" RLS policy
-- just to support one counter.
create or replace function public.increment_car_view(target_car_id uuid)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  update public.cars set view_count = view_count + 1 where id = target_car_id;
$$;

grant execute on function public.increment_car_view(uuid) to anon, authenticated;

-- ----------------------------------------------------------------------------

create table public.car_images (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars (id) on delete cascade,
  storage_path text not null,
  position integer not null default 0,
  is_cover boolean not null default false,
  width integer,
  height integer,
  created_at timestamptz not null default now(),
  unique (car_id, position)
);

comment on column public.car_images.storage_path is
  'Path within the car-images storage bucket, not a full URL. Resolved to a URL at read time.';

create index car_images_car_id_idx on public.car_images (car_id);
create unique index car_images_one_cover_idx on public.car_images (car_id) where is_cover;

-- ----------------------------------------------------------------------------

create table public.car_videos (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars (id) on delete cascade,
  storage_path text not null,
  thumbnail_path text,
  duration_seconds integer check (duration_seconds > 0),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  unique (car_id, position)
);

create index car_videos_car_id_idx on public.car_videos (car_id);

-- ----------------------------------------------------------------------------

create table public.car_feature_assignments (
  car_id uuid not null references public.cars (id) on delete cascade,
  feature_id uuid not null references public.car_features (id) on delete cascade,
  primary key (car_id, feature_id)
);

create index car_feature_assignments_feature_id_idx on public.car_feature_assignments (feature_id);

-- ----------------------------------------------------------------------------
-- Denormalized favorite_count, kept in sync with the favorites table
-- (created in a later migration) via this trigger, attached there.
create or replace function public.refresh_car_favorite_count()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    update public.cars set favorite_count = favorite_count + 1 where id = new.car_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.cars set favorite_count = greatest(favorite_count - 1, 0) where id = old.car_id;
    return old;
  end if;
  return null;
end;
$$;
