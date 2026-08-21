-- ============================================================================
-- Carz Iraq — promotions + Home feed support (Prompt 31 phase C)
-- ============================================================================
-- Backs the Customer Home screen's hero carousel ("promotions") and Popular
-- Brands section (popular_brands()). Admin authoring UI for promotions is
-- explicitly out of scope this round (Prompt 31 is customer-app-only) --
-- rows are seeded directly -- but the table, RLS, and query shape are real
-- and production-grade, matching every other reference table in this schema
-- rather than a hardcoded client-side array.

create type public.promotion_target_type as enum ('CAR', 'SHOWROOM', 'BRAND', 'URL', 'NONE');

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  image_url text not null,
  target_type public.promotion_target_type not null default 'NONE',
  -- Polymorphic like reports.target_id (docs/DATABASE.md §4.6): points at
  -- cars/showrooms/brands depending on target_type, so intentionally not a
  -- foreign key. target_url is the only target_type this couldn't cover
  -- (an external/marketing link has no row to reference at all).
  target_id uuid,
  target_url text,
  is_active boolean not null default true,
  start_at timestamptz,
  end_at timestamptz,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index promotions_active_sort_idx on public.promotions (is_active, sort_order);

create trigger promotions_set_updated_at
  before update on public.promotions
  for each row execute function public.set_updated_at();

alter table public.promotions enable row level security;

-- World-readable like every other reference table (brands, models, ...) -- a
-- pre-auth client can legitimately need the hero carousel before it has a
-- session. No INSERT/UPDATE/DELETE policy for any client role: authoring
-- has no UI this round, so a direct client mutation is impossible through
-- the API regardless of role, the same "no policy = impossible via API"
-- shape every other admin-only-for-now table in this schema already uses.
create policy "promotions_select_all" on public.promotions for select to anon, authenticated using (true);

comment on table public.promotions is
  'Backs the Home hero carousel. No client write policy exists yet -- rows are seeded/managed directly until an admin authoring screen is built.';

-- ----------------------------------------------------------------------------

-- Vehicle counts per brand for the Home "Popular Brands" section. A plain
-- function (not security definer): it only aggregates over data the calling
-- role can already read directly (brands is public-select; the three
-- statuses counted are exactly cars_select's own public-visibility set,
-- docs/DATABASE.md §6) -- there is no privilege to elevate, so invoker
-- rights (the default) are the correct, least-privilege choice, unlike the
-- admin analytics functions which genuinely need definer to see
-- cross-role/private data. `stable`, not `volatile`: pure read, safe to plan
-- once per statement. Server-side specifically so the client never has to
-- scan the whole `cars` table to count brand popularity itself (the same
-- "avoid scanning the entire vehicle database in React Native" principle
-- Prompt 23's matching engine was built around).
create function public.popular_brands(result_limit integer default 8)
returns table (
  brand_id uuid,
  name text,
  slug text,
  logo_url text,
  vehicle_count bigint
)
language sql
stable
as $$
  select b.id, b.name, b.slug, b.logo_url, count(c.id) as vehicle_count
  from public.brands b
  left join public.cars c
    on c.brand_id = b.id and c.status in ('PUBLISHED', 'RESERVED', 'SOLD')
  where b.is_active = true
  group by b.id
  order by vehicle_count desc, b.name asc
  limit result_limit;
$$;

comment on function public.popular_brands(integer) is
  'Read-only aggregate over already-public data (brands + publicly-visible cars) -- invoker rights, no RLS bypass needed.';

-- ----------------------------------------------------------------------------
-- Seed a handful of active promotions so the hero carousel has real rows to
-- render out of the box (no admin authoring UI exists yet to create these
-- through). Purely promotional copy pointing nowhere specific (NONE) --
-- deliberately not wired to a real car/showroom/brand id, since seed data
-- ids aren't stable across environments.
insert into public.promotions (title, description, image_url, target_type, sort_order) values
  ('Find Your Next Car', 'Browse thousands of verified vehicles from trusted dealers across Iraq.', 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=1200&q=80', 'NONE', 0),
  ('Request a Car', 'Tell us what you''re looking for and let dealers come to you.', 'https://images.unsplash.com/photo-1552519507-da3b142c6e3d?w=1200&q=80', 'NONE', 1),
  ('Verified Dealers Only', 'Every showroom on Carz Iraq is reviewed and approved before listing.', 'https://images.unsplash.com/photo-1449965408869-eaa3f722e40d?w=1200&q=80', 'NONE', 2);
