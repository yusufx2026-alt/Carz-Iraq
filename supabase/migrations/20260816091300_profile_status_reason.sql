-- ============================================================================
-- Carz Iraq — Admin-supplied reason for account status changes
-- ============================================================================
-- Added for the Super Admin desktop app's user-suspension workflow. A reason
-- is administrative context ("why was this account suspended"), not a
-- permanent user attribute, but it still needs to be queryable on the row
-- itself (not just buried in audit_logs.metadata) so the Admin UI can show
-- "currently suspended, because: ..." without a join. The existing
-- profiles_update_own RLS policy already allows an admin to update any
-- profile row (see 20260816091000_rls_policies.sql), and
-- prevent_profile_status_abuse() already gates who may change `status` --
-- this column rides along on that same protected update, no new policy
-- needed.

alter table public.profiles add column status_reason text;

comment on column public.profiles.status_reason is
  'Admin-supplied context for the current status (e.g. why an account was suspended). Not shown to other users; cleared/overwritten on the next status change.';

-- Re-create audit_profile_role_change() to capture the reason alongside the
-- from/to status values it already logs, instead of just from/to.
create or replace function public.audit_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.role <> old.role then
    perform public.write_audit_log(
      'profile.role_changed',
      'profile',
      new.id,
      jsonb_build_object('from', old.role, 'to', new.role)
    );
  end if;
  if new.status <> old.status then
    perform public.write_audit_log(
      'profile.status_changed',
      'profile',
      new.id,
      jsonb_build_object('from', old.status, 'to', new.status, 'reason', new.status_reason)
    );
  end if;
  return new;
end;
$$;
