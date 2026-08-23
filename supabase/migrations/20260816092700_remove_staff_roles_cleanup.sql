-- ==============================================================================
-- CARZ IRAQ MIGRATION: Roles cleanup & RLS helper updates
-- ==============================================================================
-- Renames DEALER_OWNER to DEALER, removes DEALER_STAFF and ADMIN roles,
-- and updates helper functions and policies to remove references to showroom_staff,
-- conversations, and appointments tables.
-- ==============================================================================

-- 1. Rename enum value DEALER_OWNER to DEALER
ALTER TYPE public.user_role RENAME VALUE 'DEALER_OWNER' TO 'DEALER';

-- 2. Update roles metadata table
UPDATE public.roles
SET label_en = 'Dealer',
    label_ar = 'معرض السيارات',
    description = 'Owns a dealer account and showroom.'
WHERE code = 'DEALER';

-- 3. Delete unused roles from metadata table
DELETE FROM public.roles WHERE code IN ('DEALER_STAFF', 'ADMIN');

-- 4. Re-define public.is_showroom_member without querying showroom_staff
CREATE OR REPLACE FUNCTION public.is_showroom_member(check_showroom_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.showrooms s
    JOIN public.dealers d ON d.id = s.dealer_id
    WHERE s.id = check_showroom_id AND d.owner_id = auth.uid()
  );
$$;

-- 5. Re-define public.manages_showroom without querying showroom_staff
CREATE OR REPLACE FUNCTION public.manages_showroom(check_showroom_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.showrooms s
    JOIN public.dealers d ON d.id = s.dealer_id
    WHERE s.id = check_showroom_id AND d.owner_id = auth.uid()
  );
$$;

-- 6. Re-define public.publish_system_notification without querying showroom_staff
CREATE OR REPLACE FUNCTION public.publish_system_notification(notification_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  notif public.system_notifications;
  dealer_profile_ids uuid[];
BEGIN
  IF NOT public.is_super_admin() THEN
    RAISE EXCEPTION 'Only a Super Admin may publish a system notification.';
  END IF;

  SELECT * INTO notif FROM public.system_notifications WHERE id = notification_id;
  IF notif IS NULL THEN
    RAISE EXCEPTION 'System notification % not found', notification_id;
  END IF;
  IF notif.published_at IS NOT NULL THEN
    RAISE EXCEPTION 'System notification % was already published', notification_id;
  END IF;

  IF notif.audience = 'SPECIFIC_USER' THEN
    INSERT INTO public.notifications (profile_id, type, title, body, data, priority)
    SELECT p.id, 'SYSTEM_ANNOUNCEMENT',
           CASE WHEN p.preferred_locale = 'ar' THEN notif.title_ar ELSE notif.title_en END,
           CASE WHEN p.preferred_locale = 'ar' THEN notif.message_ar ELSE notif.message_en END,
           jsonb_build_object('system_notification_id', notif.id), notif.priority
    FROM public.profiles p
    WHERE p.id = notif.target_profile_id;

  ELSIF notif.audience = 'SPECIFIC_DEALER' THEN
    SELECT array_agg(DISTINCT owner_id) INTO dealer_profile_ids
    FROM public.dealers
    WHERE id = notif.target_dealer_id;

    INSERT INTO public.notifications (profile_id, type, title, body, data, priority)
    SELECT p.id, 'SYSTEM_ANNOUNCEMENT',
           CASE WHEN p.preferred_locale = 'ar' THEN notif.title_ar ELSE notif.title_en END,
           CASE WHEN p.preferred_locale = 'ar' THEN notif.message_ar ELSE notif.message_en END,
           jsonb_build_object('system_notification_id', notif.id), notif.priority
    FROM public.profiles p
    WHERE p.id = ANY (COALESCE(dealer_profile_ids, ARRAY[]::uuid[]));

  ELSE
    INSERT INTO public.notifications (profile_id, type, title, body, data, priority)
    SELECT p.id, 'SYSTEM_ANNOUNCEMENT',
           CASE WHEN p.preferred_locale = 'ar' THEN notif.title_ar ELSE notif.title_en END,
           CASE WHEN p.preferred_locale = 'ar' THEN notif.message_ar ELSE notif.message_en END,
           jsonb_build_object('system_notification_id', notif.id), notif.priority
    FROM public.profiles p
    WHERE notif.audience = 'ALL_USERS'
       OR (notif.audience = 'CUSTOMERS' AND p.role = 'CUSTOMER')
       OR (notif.audience = 'DEALERS' AND p.role = 'DEALER');
  END IF;

  UPDATE public.system_notifications SET published_at = now() WHERE id = notification_id;

  PERFORM public.write_audit_log(
    'system_notification.published', 'system_notification', notif.id,
    jsonb_build_object('audience', notif.audience, 'priority', notif.priority)
  );
END;
$$;

-- 7. Drop and re-create profiles_select policy to remove references to dropped tables
DROP POLICY IF EXISTS "profiles_select" ON public.profiles;
CREATE POLICY "profiles_select"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    id = auth.uid()
    OR public.is_admin()
    OR role = 'DEALER'
  );

-- 8. Re-define handle_new_user to use DEALER instead of DEALER_OWNER
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  requested_role public.user_role;
BEGIN
  BEGIN
    requested_role := (new.raw_user_meta_data ->> 'role')::public.user_role;
  EXCEPTION WHEN OTHERS THEN
    requested_role := null;
  END;

  IF requested_role IS NULL OR requested_role NOT IN ('DEALER', 'CUSTOMER') THEN
    requested_role := 'CUSTOMER';
  END IF;

  IF requested_role = 'CUSTOMER' AND NOT public.get_setting_bool('marketplace.customer_registration_enabled', true) THEN
    RAISE EXCEPTION 'Customer registration is currently disabled on this platform.';
  END IF;
  IF requested_role = 'DEALER' AND NOT public.get_setting_bool('marketplace.dealer_registration_enabled', true) THEN
    RAISE EXCEPTION 'Dealer registration is currently disabled on this platform.';
  END IF;

  INSERT INTO public.profiles (id, role, full_name, email)
  VALUES (new.id, requested_role, new.raw_user_meta_data ->> 'full_name', new.email);

  RETURN new;
END;
$$;
