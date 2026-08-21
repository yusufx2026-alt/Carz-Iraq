-- ==============================================================================
-- CARZ IRAQ MIGRATION: Remove Appointments & Staff Management
-- ==============================================================================
-- Permanently removes the appointment subsystem and dealer staff subsystem to
-- simplify the application scope to:
--   Customer (Browse, Favorites, Car Requests, Chat Messaging)
--   Dealer (Vehicles, Showroom, Car Requests, Messaging, Subscription, Billing)
--   Super Admin (Management, Analytics, Moderation, Content, Settings)
-- ==============================================================================

-- 1. Drop appointments and staff tables
DROP TABLE IF EXISTS public.appointments CASCADE;
DROP TABLE IF EXISTS public.showroom_staff CASCADE;

-- 2. Drop appointment and staff enum types if no longer referenced
DROP TYPE IF EXISTS public.appointment_status CASCADE;
DROP TYPE IF EXISTS public.appointment_type CASCADE;
DROP TYPE IF EXISTS public.staff_role CASCADE;

-- 3. Drop appointment-related RPC functions
DROP FUNCTION IF EXISTS public.admin_get_appointment_counts() CASCADE;
DROP FUNCTION IF EXISTS public.admin_get_appointment_statistics() CASCADE;
DROP FUNCTION IF EXISTS public.admin_check_appointment_conflicts() CASCADE;
DROP FUNCTION IF EXISTS public.dealer_get_appointment_counts() CASCADE;

-- 4. Clean up any notification records referencing appointments
DELETE FROM public.notifications WHERE type LIKE '%APPOINTMENT%';
DELETE FROM public.dealer_notifications WHERE type LIKE '%APPOINTMENT%';
