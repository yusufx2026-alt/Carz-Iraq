-- ============================================================================
-- Carz Iraq — Subscription Plan Audit Trail (Prompt 33 Phase F)
-- ============================================================================
-- subscription_plans_super_admin_write (20260816091000_rls_policies.sql)
-- already gates every plan create/edit to a SUPER_ADMIN -- this migration
-- only adds the audit trail, same "the database writes the audit row, never
-- the client" discipline as every other mutation in this schema. Plans are
-- never hard-deleted (same "deactivate, don't delete" precedent as listings/
-- car requests/showrooms) so there is no delete trigger to add -- retiring a
-- plan is a plain is_active = false update, which the UPDATE trigger below
-- already covers.
-- ============================================================================

create or replace function public.audit_subscription_plan_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if tg_op = 'INSERT' then
    perform public.write_audit_log(
      'subscription_plan.created', 'subscription_plan', new.id,
      jsonb_build_object('code', new.code, 'name', new.name)
    );
    return new;
  end if;

  perform public.write_audit_log(
    'subscription_plan.updated', 'subscription_plan', new.id,
    jsonb_build_object(
      'name', new.name,
      'is_active_from', old.is_active, 'is_active_to', new.is_active,
      'price_amount_from', old.price_amount, 'price_amount_to', new.price_amount
    )
  );
  return new;
end;
$$;

create trigger subscription_plans_audit_created
  after insert on public.subscription_plans
  for each row execute function public.audit_subscription_plan_change();

create trigger subscription_plans_audit_updated
  after update on public.subscription_plans
  for each row execute function public.audit_subscription_plan_change();
