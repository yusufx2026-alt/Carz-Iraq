-- ============================================================================
-- Carz Iraq — Extensions & generic helper functions
-- ============================================================================
-- pgcrypto powers gen_random_uuid() for primary keys.
-- pg_trgm powers fast fuzzy/ILIKE search on brand, model, and listing text.
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- Generic "touch updated_at" trigger, reused by every table that has an
-- updated_at column instead of repeating the same trigger body everywhere.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Generic BEFORE UPDATE trigger that stamps updated_at = now() on the changed row.';
