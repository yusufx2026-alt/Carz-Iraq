-- ============================================================================
-- Carz Iraq — Denormalized profile email
-- ============================================================================
-- The Super Admin desktop app's user management (Prompt 17) needs to show
-- and search by email. The real email lives in auth.users, a schema
-- PostgREST does not expose to client roles at all -- reading it normally
-- requires supabase.auth.admin.listUsers(), which requires the
-- service_role key. This project's hard rule since the very first
-- migration is that the service_role key never exists in any client
-- (mobile or desktop) -- see docs/ARCHITECTURE.md's "Two-client backend
-- architecture" and every *_service.ts file's header comment.
--
-- The standard, RLS-friendly resolution is to mirror auth.users.email onto
-- profiles at signup and keep it in sync on change, so an ordinary
-- anon-key + RLS read of `profiles` (already allowed for admins by
-- profiles_select, 20260816091000_rls_policies.sql) is enough. profiles
-- remains the single app-facing user record; this is a read-optimization
-- copy, not a second source of truth -- auth.users.email is still what
-- Supabase Auth itself uses for login/verification.

alter table public.profiles add column email text;

comment on column public.profiles.email is
  'Denormalized copy of auth.users.email, kept in sync by handle_new_user() (on signup) and sync_profile_email() (on auth.users.email changes). Exists so RLS-protected profile reads can show/search by email without any client needing service-role access to auth.users.';

create index profiles_email_idx on public.profiles (email);

-- Re-create handle_new_user() to also copy the email at signup.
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

  insert into public.profiles (id, role, full_name, email)
  values (new.id, requested_role, new.raw_user_meta_data ->> 'full_name', new.email);

  return new;
end;
$$;

-- Keeps profiles.email in sync if the auth email ever changes later (e.g.
-- via supabase.auth.updateUser({ email })).
create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;

create trigger on_auth_user_email_updated
  after update of email on auth.users
  for each row execute function public.sync_profile_email();
