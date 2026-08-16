-- ============================================================================
-- Carz Iraq — roles & profiles
-- ============================================================================

-- Descriptive metadata for each role in the user_role enum. The enum is the
-- source of truth for referential integrity (profiles.role -> roles.code);
-- this table exists so role labels/descriptions are data (localizable, editable
-- by an admin) instead of hardcoded strings scattered across the client.
create table public.roles (
  code public.user_role primary key,
  label_en text not null,
  label_ar text not null,
  description text,
  created_at timestamptz not null default now()
);

comment on table public.roles is
  'Reference/lookup metadata for the fixed user_role enum. Not user-editable via RLS; seeded by migration.';

insert into public.roles (code, label_en, label_ar, description) values
  ('SUPER_ADMIN', 'Super Admin', 'مدير عام', 'Full platform control, including managing other admins.'),
  ('ADMIN', 'Admin', 'مدير', 'Platform moderation: users, dealers, listings, reports, content.'),
  ('DEALER_OWNER', 'Dealer Owner', 'مالك المعرض', 'Owns a dealer account and its showroom(s).'),
  ('DEALER_STAFF', 'Dealer Staff', 'موظف المعرض', 'Works at a showroom on behalf of a dealer owner.'),
  ('CUSTOMER', 'Customer', 'عميل', 'Browses, favorites, and inquires about vehicles.');

-- One row per auth.users row (id is both PK and FK, enforcing the 1:1).
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'CUSTOMER' references public.roles (code),
  full_name text,
  phone text,
  avatar_url text,
  preferred_locale text not null default 'en' check (preferred_locale in ('en', 'ar')),
  preferred_currency public.currency_code not null default 'IQD',
  status public.profile_status not null default 'ACTIVE',
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'App-facing user record extending auth.users. Created automatically by handle_new_user().';
comment on column public.profiles.status is
  'Admin-controlled account state (ban/suspend/deactivate) independent of auth.users -- see prevent_profile_status_abuse().';

create index profiles_role_idx on public.profiles (role);
create index profiles_status_idx on public.profiles (status);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Auto-provision a profile row whenever a new Supabase Auth user is created.
-- Reads an optional "role" out of the signup call's raw_user_meta_data so a
-- dealer can self-register as DEALER_OWNER; anything else (or omitted)
-- defaults to CUSTOMER. Admin roles can never be granted this way -- see the
-- check below -- they are only ever assigned by an existing admin.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  requested_role public.user_role;
begin
  begin
    requested_role := (new.raw_user_meta_data ->> 'role')::public.user_role;
  exception when others then
    requested_role := null;
  end;

  if requested_role is null or requested_role not in ('DEALER_OWNER', 'CUSTOMER') then
    requested_role := 'CUSTOMER';
  end if;

  insert into public.profiles (id, role, full_name)
  values (new.id, requested_role, new.raw_user_meta_data ->> 'full_name');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent privilege escalation: only an existing admin may change someone's
-- role. Without this, RLS would otherwise let a user UPDATE their own row
-- (to edit their name) and silently smuggle in role = 'ADMIN' at the same time.
--
-- auth.uid() is only non-null for requests that came through PostgREST with a
-- user JWT. A NULL means this is a trusted direct-database context (a
-- migration, the SQL editor, an Edge Function using the service role without
-- impersonating a user) -- there is no end-user to protect against there, and
-- blocking it would make it impossible to ever bootstrap the first admin.
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role <> old.role and auth.uid() is not null then
    if not exists (
      select 1 from public.profiles
      where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
    ) then
      raise exception 'Only an admin can change a user role.';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_self_escalation
  before update of role on public.profiles
  for each row execute function public.prevent_role_self_escalation();

-- A user may deactivate their own account (ACTIVE -> DEACTIVATED, a
-- self-service "delete my account" style action) but every other status
-- transition -- including reactivating themselves out of a SUSPENDED state
-- an admin put them in -- requires an admin. Same NULL-auth.uid() trusted-
-- context rationale as prevent_role_self_escalation().
create or replace function public.prevent_profile_status_abuse()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_is_admin boolean;
  caller_is_self boolean;
begin
  if new.status = old.status or auth.uid() is null then
    return new;
  end if;

  caller_is_admin := exists (
    select 1 from public.profiles where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  );
  caller_is_self := (auth.uid() = old.id);

  if caller_is_admin then
    return new;
  end if;

  if caller_is_self and old.status = 'ACTIVE' and new.status = 'DEACTIVATED' then
    return new;
  end if;

  raise exception 'You do not have permission to change this account status.';
end;
$$;

create trigger profiles_prevent_status_abuse
  before update of status on public.profiles
  for each row execute function public.prevent_profile_status_abuse();
