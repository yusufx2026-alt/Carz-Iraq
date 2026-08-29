-- Removes the vehicle-comparison feature end to end, per explicit request.
-- App-side code (compare screen, quick action, "Add to compare" button,
-- comparisons.service.ts, useComparisons.ts) has already been deleted; this
-- drops the now-unused backing tables (defined in
-- 20260816090600_customer_interactions.sql, RLS in
-- 20260816091000_rls_policies.sql). comparison_items first since it has the
-- FK to comparisons.
drop table if exists public.comparison_items;
drop table if exists public.comparisons;
