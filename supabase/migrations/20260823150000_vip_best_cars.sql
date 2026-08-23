-- VIP / Best Cars merchandising flags -- platform-curated promotional
-- placement for Home's new "VIP Cars" and "Best Cars" sections, set from the
-- admin dashboard's Vehicles page. Deliberately separate from the existing
-- `is_featured` column (a different, already-wired "Featured" Home section)
-- rather than overloading it, since the admin asked for two distinct toggles
-- with their own sections.
alter table public.cars
  add column is_vip boolean not null default false,
  add column is_best boolean not null default false;

create index cars_is_vip_idx on public.cars (is_vip) where is_vip;
create index cars_is_best_idx on public.cars (is_best) where is_best;

-- Only a Super Admin may set these -- this is a platform merchandising
-- decision, not something a dealer should be able to self-assign to their
-- own listing by hitting the update endpoint directly. Mirrors the existing
-- prevent_profile_status_abuse()-style "protect specific columns from
-- non-admin writers" trigger shape already used elsewhere in this schema.
create or replace function public.prevent_merchandising_flag_abuse()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if (new.is_vip is distinct from old.is_vip or new.is_best is distinct from old.is_best)
     and not public.is_admin() then
    raise exception 'Only a Super Admin may change a vehicle''s VIP/Best placement.';
  end if;
  return new;
end;
$$;

create trigger cars_prevent_merchandising_flag_abuse
  before update on public.cars
  for each row execute function public.prevent_merchandising_flag_abuse();
