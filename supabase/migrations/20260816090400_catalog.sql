-- ============================================================================
-- Carz Iraq — vehicle catalog (brands, models, variants, features)
-- ============================================================================
-- Reference data managed by admins. Kept separate from `cars` (the actual
-- listings) so listings can share/filter by a consistent taxonomy instead of
-- dealers free-typing "Toyota" / "toyota" / "TOYOTA" per listing.

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  logo_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index brands_is_active_idx on public.brands (is_active);

create trigger brands_set_updated_at
  before update on public.brands
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------

create table public.models (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id) on delete cascade,
  name text not null,
  slug text not null,
  body_type public.body_type,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (brand_id, name)
);

create index models_brand_id_idx on public.models (brand_id);

create trigger models_set_updated_at
  before update on public.models
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------

-- A specific trim/year/spec combination of a model, e.g. "2023 Camry SE 2.5L".
-- Listings (`cars`) optionally point at a variant to inherit shared specs
-- instead of every dealer re-entering identical engine/transmission data.
create table public.car_variants (
  id uuid primary key default gen_random_uuid(),
  model_id uuid not null references public.models (id) on delete cascade,
  trim text,
  year integer not null check (year between 1980 and 2100),
  engine_capacity_l numeric(3, 1) check (engine_capacity_l > 0),
  cylinders smallint check (cylinders > 0),
  fuel_type public.fuel_type,
  transmission public.transmission_type,
  drivetrain public.drivetrain_type,
  doors smallint check (doors > 0),
  seats smallint check (seats > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (model_id, trim, year)
);

create index car_variants_model_id_idx on public.car_variants (model_id);

create trigger car_variants_set_updated_at
  before update on public.car_variants
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------

create table public.car_features (
  id uuid primary key default gen_random_uuid(),
  name_en text not null unique,
  name_ar text not null,
  category public.car_feature_category not null default 'COMFORT',
  icon text,
  created_at timestamptz not null default now()
);

comment on column public.car_features.icon is
  'Key into the client''s lucide-react-native icon map, not a stored image.';
