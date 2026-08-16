-- ============================================================================
-- Carz Iraq — RLS helper functions
-- ============================================================================
-- These are reused across many policies below instead of repeating the same
-- EXISTS subquery in every "using (...)" clause. Each is SECURITY DEFINER
-- with a locked-down search_path: they read profiles/dealers/showrooms *on
-- behalf of* the caller for an authorization decision, which would otherwise
-- recurse into those tables' own RLS (and, for a table like profiles that
-- restricts self-visibility, could wrongly deny access). STABLE lets Postgres
-- cache/inline the result within a single statement.

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  );
$$;

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'SUPER_ADMIN'
  );
$$;

create or replace function public.owns_dealer(check_dealer_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1 from public.dealers
    where id = check_dealer_id and owner_id = auth.uid()
  );
$$;

-- True if the caller owns the dealer behind this showroom, or is an ACTIVE
-- staff member of it. This is the workhorse check for almost every
-- dealer-side policy (showrooms, branches, cars, conversations, ...).
create or replace function public.is_showroom_member(check_showroom_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.showrooms s
    join public.dealers d on d.id = s.dealer_id
    where s.id = check_showroom_id and d.owner_id = auth.uid()
  ) or exists (
    select 1 from public.showroom_staff st
    where st.showroom_id = check_showroom_id
      and st.profile_id = auth.uid()
      and st.status = 'ACTIVE'
  );
$$;

-- Narrower than is_showroom_member: owner or MANAGER-level staff only, for
-- actions like managing branches/staff that a plain SALES_AGENT shouldn't do.
create or replace function public.manages_showroom(check_showroom_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.showrooms s
    join public.dealers d on d.id = s.dealer_id
    where s.id = check_showroom_id and d.owner_id = auth.uid()
  ) or exists (
    select 1 from public.showroom_staff st
    where st.showroom_id = check_showroom_id
      and st.profile_id = auth.uid()
      and st.status = 'ACTIVE'
      and st.staff_role = 'MANAGER'
  );
$$;
