-- ==============================================================================
-- CARZ IRAQ MIGRATION: Remove Messaging Subsystem
-- ==============================================================================
-- Permanently removes customer <-> dealer messaging and realtime chat.
-- Primary interaction between Customer and Dealer is now centered on:
--   Customer Car Request -> Dealer Vehicle Matching Response
-- ==============================================================================

-- 1. Drop messages and conversations tables
DROP TABLE IF EXISTS public.messages CASCADE;
DROP TABLE IF EXISTS public.conversations CASCADE;

-- 2. Drop message helper RPC functions if any
DROP FUNCTION IF EXISTS public.get_or_create_conversation(uuid, uuid, uuid) CASCADE;
DROP FUNCTION IF EXISTS public.mark_conversation_read(uuid, uuid) CASCADE;

-- 3. Clean up notification records referencing messages
DELETE FROM public.notifications WHERE type = 'MESSAGE';
DELETE FROM public.dealer_notifications WHERE type = 'MESSAGE';
