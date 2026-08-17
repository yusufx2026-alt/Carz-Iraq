-- ============================================================================
-- Carz Iraq — Vehicle listing suspension (Super Admin Vehicle Moderation)
-- ============================================================================
-- The listing lifecycle (20260816090500_cars.sql) covers moderation
-- (PENDING_REVIEW -> APPROVED/REJECTED) and ordinary availability
-- (PUBLISHED -> RESERVED/SOLD -> ARCHIVED), but has no way to represent an
-- admin pulling an already-live listing for a rules violation independent of
-- the dealer's own SOLD/ARCHIVED actions (Prompt 19). Add that as a new
-- terminal-ish branch off the two "live" states, reusing every existing
-- mechanism (audit_car_status_change() already logs any status change
-- generically; cars_select's RLS allow-list already excludes any status not
-- explicitly listed, so a suspended car silently drops out of public
-- visibility with no RLS change needed) rather than introducing a second
-- "availability" column, which would be a schema redesign the phase brief
-- explicitly rules out.

alter type public.listing_status add value if not exists 'SUSPENDED';

-- ----------------------------------------------------------------------------
-- Extend the transition allow-list + admin-only enforcement.
-- ----------------------------------------------------------------------------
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
    ('PUBLISHED', 'SUSPENDED'),
    ('RESERVED', 'PUBLISHED'),
    ('RESERVED', 'SOLD'),
    ('RESERVED', 'ARCHIVED'),
    ('RESERVED', 'SUSPENDED'),
    ('SUSPENDED', 'PUBLISHED'),
    ('SOLD', 'ARCHIVED'),
    ('ARCHIVED', 'DRAFT')
  );

  if not transition_allowed and not caller_is_admin then
    raise exception 'Invalid listing status transition: % -> %', old.status, new.status;
  end if;

  if old.status = 'PENDING_REVIEW' and new.status in ('APPROVED', 'REJECTED') and not caller_is_admin then
    raise exception 'Only an admin can approve or reject a listing.';
  end if;

  -- Suspending pulls a live listing for a platform-rules reason, and
  -- restoring reverses that -- both are moderation calls a dealer must not
  -- be able to reach on their own listing, exactly like approve/reject.
  if (new.status = 'SUSPENDED' or old.status = 'SUSPENDED') and not caller_is_admin then
    raise exception 'Only an admin can suspend or restore a listing.';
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
  elsif new.status = 'SUSPENDED' then
    -- Keep the caller-submitted rejection_reason as the suspension reason
    -- (reused field, not a new column -- same free-text slot REJECTED uses).
    null;
  else
    new.rejection_reason := null;
  end if;

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Extend the listing-status notification to cover suspend/restore, and
-- disambiguate "restored to PUBLISHED" from the ordinary APPROVED->PUBLISHED
-- publish notification (both land on new.status = 'PUBLISHED').
-- ----------------------------------------------------------------------------
create or replace function public.notify_on_car_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.status is distinct from old.status and new.status in ('APPROVED', 'REJECTED', 'PUBLISHED', 'SUSPENDED') then
    perform public.create_notification(
      new.created_by, 'LISTING_STATUS',
      case
        when new.status = 'APPROVED' then 'Listing approved'
        when new.status = 'REJECTED' then 'Listing rejected'
        when new.status = 'SUSPENDED' then 'Listing suspended'
        when new.status = 'PUBLISHED' and old.status = 'SUSPENDED' then 'Listing restored'
        else 'Listing published'
      end,
      new.rejection_reason,
      jsonb_build_object('car_id', new.id)
    );
  end if;
  return new;
end;
$$;
