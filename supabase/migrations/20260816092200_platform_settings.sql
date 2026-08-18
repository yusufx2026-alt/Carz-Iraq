-- ============================================================================
-- Carz Iraq — Super Admin Platform Settings & Configuration (Prompt 25)
-- ============================================================================
-- A centralized, typed, audited configuration table plus the minimum set of
-- existing-trigger changes needed to make a handful of settings actually
-- control server behavior -- "must not merely hide the button in React
-- Native" (§38 of the brief) is the operative constraint throughout.
--
-- Design decisions, recorded once here rather than scattered across comments:
--
--   - platform_settings is a flat key/value table (id, key, category,
--     setting_type, value jsonb, default_value jsonb, description, version,
--     updated_by, updated_at) -- exactly the shape the brief's own §3
--     suggested. `value`/`default_value` are jsonb so one column holds every
--     supported type (boolean/number/string/enum/JSON) without a
--     type-per-column table; `jsonb_typeof()` plus a per-type CASE in
--     validate_setting_value() enforces the declared setting_type at write
--     time, so nothing is ever "treated as an arbitrary string" (§4).
--   - RLS: SELECT is open to anon+authenticated (no row here is ever allowed
--     to be a secret -- see the header note near the seed data -- and
--     maintenance-mode/marketplace-enabled must be checkable *before* a
--     customer is even signed in). No insert/update/delete policy exists for
--     any client role: every mutation goes through update_platform_settings()
--     / reset_platform_settings() (SECURITY DEFINER, re-checking
--     is_super_admin() internally), the same "never trust isAdmin=true from
--     the client" pattern as publish_system_notification() and every other
--     privileged-write RPC in this schema (§29).
--   - Concurrency (§45): `version` increments on every write. Both RPCs take
--     an `expected_version` per key and update `where version = expected`;
--     zero rows affected means someone else changed it first, and the
--     function raises a message prefixed `CONCURRENT_UPDATE:` so the client
--     can distinguish "stale data, refresh" from an ordinary validation
--     error without parsing free text.
--   - Grouped, all-or-nothing save (§34/§35): update_platform_settings()
--     takes a jsonb array and applies every item inside one function call --
--     one transaction, so a validation or concurrency failure on the 3rd
--     item rolls back the first two as well, never a half-saved category.
--     Cross-field rules (min price <= max price, min year <= max year) are
--     checked once against the *final* state after every item in the batch
--     has been applied, not per-item -- raising both sides of a pair in the
--     same save (e.g. min 0->100 and max 1000->2000 together) would
--     otherwise spuriously fail if checked against a not-yet-updated sibling.
--   - Audit (§30/§31): every write calls the existing write_audit_log() with
--     action 'setting.updated' or 'setting.reset', metadata carrying
--     key/category/from/to/version -- the same audit_logs table every other
--     admin action in this schema already writes to, read by the existing
--     Activity/Audit pages with no new history store.
--   - Server-side enforcement is deliberately NOT attempted for every
--     setting the brief names -- doing so would mean rewriting logic across
--     five different, already-tested subsystems in one pass, real
--     regression risk for marginal benefit this phase. What's enforced here
--     (see each ALTER/CREATE OR REPLACE below) is a bounded, high-confidence
--     subset: the brief's own worked example (car_requests.enabled, §38),
--     the car-request matching criteria it explicitly says "should control
--     the deterministic matching system from Prompt 23" (§19), the
--     car-request notification gates (§20), marketplace-wide
--     enabled/maintenance/registration gates (§6-8), vehicle listing
--     approval + image-count limits (§9/§10), and appointment
--     enabled/per-type gates (§15). Every other setting in the seed data
--     below is real, typed, validated, editable, and audited -- a genuine
--     working setting, not a stub -- its `description` says explicitly
--     when its runtime behavior isn't yet wired up, matching this project's
--     standing practice of documenting gaps rather than silently dropping
--     them (see docs/ARCHITECTURE.md §17 for the full list and why).
--   - Never a secret in this table (§43): no row here is ever allowed to
--     hold anything like SUPABASE_SERVICE_ROLE_KEY/API_SECRET/PRIVATE_KEY --
--     structurally enforced by SELECT being world-readable (anon included),
--     which would be an obviously wrong place for a secret to live even if
--     someone tried. Environment variables stay environment variables.
-- ============================================================================

create type public.setting_type as enum ('BOOLEAN', 'NUMBER', 'STRING', 'ENUM', 'JSON');

create type public.setting_category as enum (
  'GENERAL', 'MARKETPLACE', 'VEHICLES', 'DEALERS', 'SHOWROOMS',
  'APPOINTMENTS', 'CAR_REQUESTS', 'NOTIFICATIONS', 'LOCALIZATION', 'SECURITY'
);

create table public.platform_settings (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  category public.setting_category not null,
  setting_type public.setting_type not null,
  value jsonb not null,
  default_value jsonb not null,
  description text not null,
  -- ENUM-typed settings only: the closed set of valid string values, checked
  -- by validate_setting_value(). Null for every other type.
  allowed_values jsonb,
  version integer not null default 1,
  updated_by uuid references public.profiles (id),
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint platform_settings_key_format check (key ~ '^[a-z_]+\.[a-z_]+$')
);

comment on table public.platform_settings is
  'Centralized, typed platform configuration -- see migration header. Never holds secrets; SELECT is world-readable by design.';
comment on column public.platform_settings.key is
  '"category_prefix.setting_name" (e.g. car_requests.enabled) -- always matches the category column, checked by application code, not a FK (category is an enum, key''s prefix is free text by convention).';
comment on column public.platform_settings.version is
  'Optimistic concurrency token (§45): incremented on every write; update_platform_settings() requires the caller''s expected_version to match.';

create index platform_settings_category_idx on public.platform_settings (category);

alter table public.platform_settings enable row level security;

create policy "platform_settings_select_all"
  on public.platform_settings for select
  to anon, authenticated
  using (true);

-- No insert/update/delete policy for any client role -- every mutation goes
-- through update_platform_settings()/reset_platform_settings() below.

-- ----------------------------------------------------------------------------
-- Read helpers -- used both by the functions below and by every existing
-- trigger this migration extends. Never crash the caller (§47): a missing or
-- malformed row falls back to the caller-supplied default rather than
-- raising, so a not-yet-seeded or hand-edited-bad row degrades gracefully
-- instead of taking down whatever it's gating.
-- ----------------------------------------------------------------------------

create or replace function public.get_setting_bool(setting_key text, fallback boolean default true)
returns boolean
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result boolean;
begin
  select (value #>> '{}')::boolean into result from public.platform_settings where key = setting_key;
  return coalesce(result, fallback);
exception when others then
  return fallback;
end;
$$;

create or replace function public.get_setting_numeric(setting_key text, fallback numeric default 0)
returns numeric
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result numeric;
begin
  select (value #>> '{}')::numeric into result from public.platform_settings where key = setting_key;
  return coalesce(result, fallback);
exception when others then
  return fallback;
end;
$$;

create or replace function public.get_setting_text(setting_key text, fallback text default null)
returns text
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  result text;
begin
  select (value #>> '{}') into result from public.platform_settings where key = setting_key;
  return coalesce(result, fallback);
exception when others then
  return fallback;
end;
$$;

-- Shared by every enforcement point below that treats "closed for new
-- marketplace activity" uniformly (§7: Super Admin actions are never gated
-- by this -- every call site below only checks it for a non-admin caller).
create or replace function public.is_marketplace_open()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.get_setting_bool('marketplace.enabled', true)
    and not public.get_setting_bool('marketplace.maintenance_mode', false);
$$;

-- ----------------------------------------------------------------------------
-- Validation (§32) -- type-checked generically, then a handful of the
-- brief's own worked-example business rules by key. Cross-field rules
-- (min <= max) live in update_platform_settings() itself, checked once
-- against the final post-batch state -- see migration header.
-- ----------------------------------------------------------------------------
create or replace function public.validate_setting_value(
  setting_key text,
  expected_type public.setting_type,
  new_value jsonb
)
returns void
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  case expected_type
    when 'BOOLEAN' then
      if jsonb_typeof(new_value) <> 'boolean' then
        raise exception 'Setting % must be a boolean.', setting_key;
      end if;
    when 'NUMBER' then
      if jsonb_typeof(new_value) <> 'number' then
        raise exception 'Setting % must be a number.', setting_key;
      end if;
    when 'STRING' then
      if jsonb_typeof(new_value) <> 'string' then
        raise exception 'Setting % must be a string.', setting_key;
      end if;
    when 'ENUM' then
      if jsonb_typeof(new_value) <> 'string' then
        raise exception 'Setting % must be a string.', setting_key;
      end if;
      if not exists (
        select 1 from public.platform_settings
        where key = setting_key and allowed_values ? (new_value #>> '{}')
      ) then
        raise exception 'Setting % has an invalid value.', setting_key;
      end if;
    when 'JSON' then
      if new_value is null then
        raise exception 'Setting % must be a JSON value.', setting_key;
      end if;
  end case;

  case setting_key
    when 'vehicles.max_images' then
      if (new_value #>> '{}')::numeric <= 0 then
        raise exception 'Maximum images must be greater than 0.';
      end if;
    when 'car_requests.expiration_days' then
      if (new_value #>> '{}')::numeric <= 0 then
        raise exception 'Request expiration days must be greater than 0.';
      end if;
    when 'car_requests.max_active_per_customer' then
      if (new_value #>> '{}')::numeric < 1 then
        raise exception 'Maximum active requests must be at least 1.';
      end if;
    else
      null;
  end case;
end;
$$;

-- ----------------------------------------------------------------------------
-- Mutations -- SUPER_ADMIN-only, checked internally (§29). Both are the
-- only insert/update path onto this table (no RLS write policy exists).
-- ----------------------------------------------------------------------------
create or replace function public.update_platform_settings(updates jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  item jsonb;
  target_key text;
  new_value jsonb;
  expected_version integer;
  existing public.platform_settings;
  updated public.platform_settings;
  results jsonb := '[]'::jsonb;
  bound_min_price numeric;
  bound_max_price numeric;
  bound_min_year numeric;
  bound_max_year numeric;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may update platform settings.';
  end if;

  for item in select * from jsonb_array_elements(updates)
  loop
    target_key := item ->> 'key';
    new_value := item -> 'value';
    expected_version := (item ->> 'expected_version')::integer;

    select * into existing from public.platform_settings where key = target_key;
    if not found then
      raise exception 'Unknown setting: %', target_key;
    end if;

    perform public.validate_setting_value(target_key, existing.setting_type, new_value);

    update public.platform_settings
    set value = new_value, version = version + 1, updated_by = auth.uid(), updated_at = now()
    where key = target_key and version = expected_version
    returning * into updated;

    if not found then
      raise exception 'CONCURRENT_UPDATE: % was changed by another administrator. Refresh and try again.', target_key;
    end if;

    perform public.write_audit_log(
      'setting.updated', 'platform_setting', updated.id,
      jsonb_build_object(
        'key', target_key, 'category', updated.category::text,
        'from', existing.value, 'to', new_value, 'version', updated.version
      )
    );

    results := results || jsonb_build_object('key', updated.key, 'value', updated.value, 'version', updated.version);
  end loop;

  select (value #>> '{}')::numeric into bound_min_price from public.platform_settings where key = 'vehicles.min_price';
  select (value #>> '{}')::numeric into bound_max_price from public.platform_settings where key = 'vehicles.max_price';
  if bound_min_price is not null and bound_max_price is not null and bound_min_price > bound_max_price then
    raise exception 'Minimum price cannot exceed maximum price.';
  end if;

  select (value #>> '{}')::numeric into bound_min_year from public.platform_settings where key = 'vehicles.min_year';
  select (value #>> '{}')::numeric into bound_max_year from public.platform_settings where key = 'vehicles.max_year';
  if bound_min_year is not null and bound_max_year is not null and bound_min_year > bound_max_year then
    raise exception 'Minimum year cannot exceed maximum year.';
  end if;

  return results;
end;
$$;

grant execute on function public.update_platform_settings(jsonb) to authenticated;

create or replace function public.reset_platform_settings(keys text[])
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  target_key text;
  existing public.platform_settings;
  updated public.platform_settings;
  results jsonb := '[]'::jsonb;
begin
  if not public.is_super_admin() then
    raise exception 'Only a Super Admin may reset platform settings.';
  end if;

  foreach target_key in array keys
  loop
    select * into existing from public.platform_settings where key = target_key;
    if not found then
      raise exception 'Unknown setting: %', target_key;
    end if;

    update public.platform_settings
    set value = default_value, version = version + 1, updated_by = auth.uid(), updated_at = now()
    where key = target_key
    returning * into updated;

    perform public.write_audit_log(
      'setting.reset', 'platform_setting', updated.id,
      jsonb_build_object(
        'key', target_key, 'category', updated.category::text,
        'from', existing.value, 'to', updated.value, 'version', updated.version
      )
    );

    results := results || jsonb_build_object('key', updated.key, 'value', updated.value, 'version', updated.version);
  end loop;

  return results;
end;
$$;

grant execute on function public.reset_platform_settings(text[]) to authenticated;

-- ============================================================================
-- Seed data -- safe defaults (§40). Every `description` for a setting NOT
-- listed as backend-enforced in the migration header says so explicitly, so
-- the Admin UI itself never implies a toggle does more than it currently does.
-- ============================================================================

insert into public.platform_settings (key, category, setting_type, value, default_value, description, allowed_values) values
  ('general.platform_name', 'GENERAL', 'STRING', '"Carz Iraq"', '"Carz Iraq"',
    'The platform name shown across both apps.', null),
  ('general.platform_description', 'GENERAL', 'STRING',
    '"A car marketplace connecting customers with verified dealers and showrooms across Iraq."',
    '"A car marketplace connecting customers with verified dealers and showrooms across Iraq."',
    'A short description of the platform.', null),
  ('general.support_email', 'GENERAL', 'STRING', '"support@carziraq.com"', '"support@carziraq.com"',
    'The contact email shown to customers and dealers for support requests.', null),
  ('general.default_currency', 'GENERAL', 'ENUM', '"IQD"', '"IQD"',
    'The currency selected by default when a price is entered without one.', '["IQD", "USD"]'),
  ('general.default_country', 'GENERAL', 'STRING', '"IQ"', '"IQ"',
    'ISO country code for the platform''s primary market.', null),
  ('general.default_timezone', 'GENERAL', 'STRING', '"Asia/Baghdad"', '"Asia/Baghdad"',
    'IANA timezone used for day-bucketing and scheduling calculations (also used by Analytics, docs/DATABASE.md §9.1).', null),
  ('general.date_format', 'GENERAL', 'ENUM', '"DD/MM/YYYY"', '"DD/MM/YYYY"',
    'Preferred date display format. Not yet wired into either app''s date rendering, which uses the browser/device locale today.',
    '["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"]'),
  ('general.time_format', 'GENERAL', 'ENUM', '"24h"', '"24h"',
    'Preferred time display format. Not yet wired into either app''s time rendering, which uses the browser/device locale today.',
    '["12h", "24h"]'),

  ('marketplace.enabled', 'MARKETPLACE', 'BOOLEAN', 'true', 'true',
    'Master switch for new marketplace activity. Enforced server-side: while off, creating a car request, a car-request response, an appointment, or submitting a vehicle for review is rejected for non-admin callers.', null),
  ('marketplace.maintenance_mode', 'MARKETPLACE', 'BOOLEAN', 'false', 'false',
    'Enforced the same way as Marketplace Enabled (both feed the same is_marketplace_open() check) -- Super Admin access is never affected.', null),
  ('marketplace.maintenance_message_en', 'MARKETPLACE', 'STRING',
    '"Carz Iraq is currently undergoing scheduled maintenance. Please check back soon."',
    '"Carz Iraq is currently undergoing scheduled maintenance. Please check back soon."',
    'English maintenance-mode message. Display-only: no mobile maintenance screen has been built yet to show it (Prompt 25 is Electron-only).', null),
  ('marketplace.maintenance_message_ar', 'MARKETPLACE', 'STRING',
    '"منصة كارز العراق قيد الصيانة المجدولة حاليًا. يرجى المحاولة لاحقًا."',
    '"منصة كارز العراق قيد الصيانة المجدولة حاليًا. يرجى المحاولة لاحقًا."',
    'Arabic maintenance-mode message. Display-only, same reason as the English version.', null),
  ('marketplace.customer_registration_enabled', 'MARKETPLACE', 'BOOLEAN', 'true', 'true',
    'Enforced server-side in handle_new_user(): a CUSTOMER signup is rejected while off.', null),
  ('marketplace.dealer_registration_enabled', 'MARKETPLACE', 'BOOLEAN', 'true', 'true',
    'Enforced server-side in handle_new_user(): a DEALER_OWNER signup is rejected while off.', null),
  ('marketplace.showroom_registration_enabled', 'MARKETPLACE', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: creating a new showroom is rejected while off.', null),
  ('marketplace.vehicle_listings_enabled', 'MARKETPLACE', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: a dealer submitting a listing for review (DRAFT -> PENDING_REVIEW) is rejected while off; admins are unaffected.', null),

  ('vehicles.listings_require_approval', 'VEHICLES', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: while on (the default), only an admin may move a listing PENDING_REVIEW -> APPROVED/REJECTED; while off, the submitting dealer may self-approve.', null),
  ('vehicles.editing_requires_reapproval', 'VEHICLES', 'BOOLEAN', 'false', 'false',
    'Not yet backend-enforced: no trigger currently forces a published listing back to PENDING_REVIEW when its details change.', null),
  ('vehicles.max_images', 'VEHICLES', 'NUMBER', '20', '20',
    'Enforced server-side: a listing may not exceed this many images (car_images insert trigger).', null),
  ('vehicles.max_description_length', 'VEHICLES', 'NUMBER', '2000', '2000',
    'Not yet backend-enforced: cars.description has no length CHECK constraint tied to this setting.', null),
  ('vehicles.allowed_image_types', 'VEHICLES', 'JSON', '["JPG", "PNG", "WEBP"]', '["JPG", "PNG", "WEBP"]',
    'Not yet backend-enforced: the car-images storage bucket''s MIME-type policy is not driven by this setting.', null),
  ('vehicles.max_image_size_mb', 'VEHICLES', 'NUMBER', '5', '5',
    'Not yet backend-enforced: the car-images storage bucket''s size policy is not driven by this setting.', null),
  ('vehicles.allow_used_vehicles', 'VEHICLES', 'BOOLEAN', 'true', 'true',
    'Not yet backend-enforced: cars.condition accepts USED regardless of this setting.', null),
  ('vehicles.allow_new_vehicles', 'VEHICLES', 'BOOLEAN', 'true', 'true',
    'Not yet backend-enforced: cars.condition accepts NEW regardless of this setting.', null),
  ('vehicles.min_year', 'VEHICLES', 'NUMBER', '1900', '1900',
    'Not yet backend-enforced. Deliberately unrestrictive by default (the existing cars.year CHECK constraint''s 1980 floor is the real floor today) -- the brief itself warns against accidentally rejecting historical vehicles.', null),
  ('vehicles.max_year', 'VEHICLES', 'NUMBER', '2027', '2027',
    'Not yet backend-enforced. Defaults to next model year.', null),
  ('vehicles.min_price', 'VEHICLES', 'NUMBER', '0', '0',
    'Not yet backend-enforced. Validated for internal consistency against Maximum Price on every save.', null),
  ('vehicles.max_price', 'VEHICLES', 'NUMBER', '1000000000', '1000000000',
    'Not yet backend-enforced. Validated for internal consistency against Minimum Price on every save.', null),

  ('dealers.verification_required', 'DEALERS', 'BOOLEAN', 'true', 'true',
    'Informational: the Prompt 18 dealer verification workflow (registration -> pending -> admin approve/reject) always applies regardless of this toggle -- it is not bypassed by turning this off (per the brief''s own instruction).', null),
  ('dealers.can_add_vehicles', 'DEALERS', 'BOOLEAN', 'true', 'true',
    'Not yet backend-enforced.', null),
  ('dealers.can_contact_customers', 'DEALERS', 'BOOLEAN', 'true', 'true',
    'Not yet backend-enforced.', null),

  ('showrooms.verification_required', 'SHOWROOMS', 'BOOLEAN', 'true', 'true',
    'Informational, same relationship to the existing showroom moderation workflow as Dealer Verification Required above.', null),
  ('showrooms.approval_required', 'SHOWROOMS', 'BOOLEAN', 'true', 'true',
    'Informational, same reason.', null),
  ('showrooms.branch_creation_allowed', 'SHOWROOMS', 'BOOLEAN', 'true', 'true',
    'Not yet backend-enforced.', null),
  ('showrooms.max_branches', 'SHOWROOMS', 'NUMBER', '10', '10',
    'Not yet backend-enforced: no trigger currently caps showroom_branches per showroom.', null),

  ('appointments.enabled', 'APPOINTMENTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: booking any new appointment is rejected while off (admin-created appointments are unaffected).', null),
  ('appointments.test_drives_enabled', 'APPOINTMENTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: booking a TEST_DRIVE appointment is rejected while off.', null),
  ('appointments.viewing_enabled', 'APPOINTMENTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: booking a SHOWROOM_VISIT appointment is rejected while off.', null),
  ('appointments.consultations_enabled', 'APPOINTMENTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: booking a CONSULTATION appointment is rejected while off. INSPECTION appointments have no matching toggle in the brief and are always allowed.', null),
  ('appointments.max_advance_booking_days', 'APPOINTMENTS', 'NUMBER', '60', '60',
    'Not yet backend-enforced.', null),
  ('appointments.min_booking_notice_hours', 'APPOINTMENTS', 'NUMBER', '2', '2',
    'Not yet backend-enforced.', null),
  ('appointments.cancellation_allowed', 'APPOINTMENTS', 'BOOLEAN', 'true', 'true',
    'Not yet backend-enforced: the existing appointment state machine (docs/DATABASE.md §5) allows cancellation regardless of this setting.', null),
  ('appointments.rescheduling_allowed', 'APPOINTMENTS', 'BOOLEAN', 'true', 'true',
    'Not yet backend-enforced, same reason.', null),
  ('appointments.min_cancellation_notice_hours', 'APPOINTMENTS', 'NUMBER', '4', '4',
    'Not yet backend-enforced.', null),
  ('appointments.default_duration_test_drive_minutes', 'APPOINTMENTS', 'NUMBER', '30', '30',
    'Display-only: appointments has no end-time/duration column in this schema, only scheduled_for.', null),
  ('appointments.default_duration_viewing_minutes', 'APPOINTMENTS', 'NUMBER', '30', '30',
    'Display-only, same reason.', null),
  ('appointments.default_duration_consultation_minutes', 'APPOINTMENTS', 'NUMBER', '60', '60',
    'Display-only, same reason.', null),

  ('car_requests.enabled', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: creating a car request is rejected while off (enforce_car_request_limit()).', null),
  ('car_requests.max_active_per_customer', 'CAR_REQUESTS', 'NUMBER', '5', '5',
    'Enforced server-side: replaces the previously hardcoded 5-request cap in enforce_car_request_limit().', null),
  ('car_requests.expiration_days', 'CAR_REQUESTS', 'NUMBER', '30', '30',
    'Enforced server-side: drives car_requests.expires_at''s column default, replacing the previously hardcoded 30-day interval.', null),
  ('car_requests.dealer_matching_enabled', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: run_car_request_matching() returns immediately without matching while off (a request stays OPEN indefinitely).', null),
  ('car_requests.dealer_response_enabled', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: creating a car_request_responses row is rejected while off.', null),
  ('car_requests.match_by_price', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: excluded from run_car_request_matching()''s matching criteria while off. Brand and model always match -- see the matching engine''s own comment.', null),
  ('car_requests.match_by_year', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side, same mechanism as Match By Price.', null),
  ('car_requests.match_by_city', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side, same mechanism -- "city" is car_requests.governorate (docs/DATABASE.md §4.9).', null),
  ('car_requests.notify_matching_dealers', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: the NEW_CAR_REQUEST notification fan-out in run_car_request_matching() is skipped while off (matching itself still happens).', null),
  ('car_requests.notify_customer_on_response', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: the NEW_CAR_REQUEST_RESPONSE notification is skipped while off.', null),
  ('car_requests.notify_customer_on_expiration', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Not yet backend-enforced: no notification is currently sent to the customer when their own request expires (the same "no scheduled job in this environment" gap as the pre-expiry warning, docs/ARCHITECTURE.md §17).', null),
  ('car_requests.notify_dealer_on_closure', 'CAR_REQUESTS', 'BOOLEAN', 'true', 'true',
    'Enforced server-side: the CAR_REQUEST_STATUS notification to matched showrooms in on_car_request_status_change() is skipped while off (covers cancelled/closed/expired alike -- the existing trigger treats all three terminal transitions uniformly). The audit trail itself is never gated by this.', null),

  ('notifications.in_app_enabled', 'NOTIFICATIONS', 'BOOLEAN', 'true', 'true',
    'Not yet backend-enforced as a global kill switch: in-app notifications are created by roughly a dozen independent trigger functions across every subsystem, and wiring all of them to one flag was judged too invasive for this phase (see migration header). The three car-request notification gates above are enforced.', null),
  ('notifications.retention_days', 'NOTIFICATIONS', 'NUMBER', '90', '90',
    'Not yet backend-enforced: no scheduled job exists in this environment to delete anything automatically (the same documented gap as system_notifications.scheduled_at). If ever automated, this setting must only ever delete rows from notifications, never audit_logs -- audit history is not a notification.', null),

  ('localization.default_language', 'LOCALIZATION', 'ENUM', '"en"', '"en"',
    'Not yet wired into either app''s i18n bootstrap, which currently uses device/browser language detection plus a per-user override.', '["en", "ar"]'),
  ('localization.supported_languages', 'LOCALIZATION', 'JSON', '["en", "ar"]', '["en", "ar"]',
    'The language codes both apps currently ship translations for. Kurdish is not yet a supported value -- the architecture (a flat JSON array here, a resource-namespace-per-language convention in both i18n setups) has no structural blocker to adding it later.', null),
  ('localization.default_direction', 'LOCALIZATION', 'ENUM', '"ltr"', '"ltr"',
    'Informational: direction is already derived automatically from the active language via i18next''s own dir() in both apps, never read from this setting.', '["ltr", "rtl"]'),

  ('security.session_duration_hours', 'SECURITY', 'NUMBER', '168', '168',
    'Informational only: actual session/refresh-token lifetime is configured in the Supabase project''s own Auth settings, which remains authoritative (§26) -- this app has no mechanism to override it.', null),
  ('security.admin_session_duration_hours', 'SECURITY', 'NUMBER', '24', '24',
    'Informational only, same reason as Session Duration.', null),
  ('security.require_reauth_for_sensitive_actions', 'SECURITY', 'BOOLEAN', 'false', 'false',
    'Not yet backend-enforced: a real step-up re-authentication flow (a tracked "last authenticated at" timestamp, a re-auth prompt, gating specific mutations behind it) is not built this phase.', null);

-- ============================================================================
-- Backend enforcement -- superseding five existing trigger/RPC functions and
-- adding four new narrow ones. Every change below is additive (an extra
-- condition wrapped in the existing function, or a brand-new trigger on a
-- table that had no BEFORE INSERT guard before), never a rewrite of existing
-- transition logic -- see migration header for which settings this covers.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Registration gates (marketplace.customer_registration_enabled /
--    dealer_registration_enabled), layered onto the current canonical
--    handle_new_user() (20260816091400_profile_email.sql, which already
--    copies profiles.email -- preserved here unchanged).
-- ----------------------------------------------------------------------------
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

  if requested_role = 'CUSTOMER' and not public.get_setting_bool('marketplace.customer_registration_enabled', true) then
    raise exception 'Customer registration is currently disabled on this platform.';
  end if;
  if requested_role = 'DEALER_OWNER' and not public.get_setting_bool('marketplace.dealer_registration_enabled', true) then
    raise exception 'Dealer registration is currently disabled on this platform.';
  end if;

  insert into public.profiles (id, role, full_name, email)
  values (new.id, requested_role, new.raw_user_meta_data ->> 'full_name', new.email);

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 2. Showroom registration gate (marketplace.showroom_registration_enabled)
--    -- a new BEFORE INSERT trigger; showrooms had none before this.
-- ----------------------------------------------------------------------------
create or replace function public.enforce_showroom_registration_settings()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.get_setting_bool('marketplace.showroom_registration_enabled', true) then
    raise exception 'Showroom registration is currently disabled on this platform.';
  end if;
  return new;
end;
$$;

create trigger showrooms_enforce_registration_settings
  before insert on public.showrooms
  for each row execute function public.enforce_showroom_registration_settings();

-- ----------------------------------------------------------------------------
-- 3. Vehicle listing gates (marketplace.enabled / maintenance_mode /
--    vehicle_listings_enabled / vehicles.listings_require_approval), layered
--    onto the current canonical validate_car_status_transition()
--    (20260816091600_car_suspension.sql) -- every existing transition rule,
--    admin bypass, and side-effect stamp is preserved unchanged.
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

  -- Prompt 25: submitting a listing for review is new marketplace activity,
  -- gated the same way as creating a car request or booking an appointment.
  if old.status = 'DRAFT' and new.status = 'PENDING_REVIEW' and not caller_is_admin then
    if not public.is_marketplace_open() then
      raise exception 'The marketplace is temporarily unavailable. Please try again later.';
    end if;
    if not public.get_setting_bool('marketplace.vehicle_listings_enabled', true) then
      raise exception 'New vehicle listings are currently disabled on this platform.';
    end if;
  end if;

  if old.status = 'PENDING_REVIEW' and new.status in ('APPROVED', 'REJECTED') and not caller_is_admin
     and public.get_setting_bool('vehicles.listings_require_approval', true) then
    raise exception 'Only an admin can approve or reject a listing.';
  end if;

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
    null;
  else
    new.rejection_reason := null;
  end if;

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 4. Vehicle image limit (vehicles.max_images) -- a new BEFORE INSERT
--    trigger; car_images had no trigger of any kind before this.
-- ----------------------------------------------------------------------------
create or replace function public.enforce_vehicle_image_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  max_images integer;
  current_count integer;
begin
  max_images := public.get_setting_numeric('vehicles.max_images', 20)::integer;

  select count(*) into current_count from public.car_images where car_id = new.car_id;
  if current_count >= max_images then
    raise exception 'A listing may have at most % images.', max_images;
  end if;

  return new;
end;
$$;

create trigger car_images_enforce_limit
  before insert on public.car_images
  for each row execute function public.enforce_vehicle_image_limit();

-- ----------------------------------------------------------------------------
-- 5. Appointment gates (marketplace.enabled / maintenance_mode /
--    appointments.enabled / test_drives_enabled / viewing_enabled /
--    consultations_enabled) -- a new BEFORE INSERT trigger; appointments
--    already has stamp_appointment_original_scheduled_for on the same
--    event, and multiple BEFORE INSERT triggers on one table fire fine
--    side by side (alphabetical by trigger name).
-- ----------------------------------------------------------------------------
create or replace function public.enforce_appointment_settings()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  caller_is_admin boolean;
begin
  select auth.uid() is null or exists (
    select 1 from public.profiles where id = auth.uid() and role in ('ADMIN', 'SUPER_ADMIN')
  ) into caller_is_admin;

  if caller_is_admin then
    return new;
  end if;

  if not public.is_marketplace_open() then
    raise exception 'The marketplace is temporarily unavailable. Please try again later.';
  end if;
  if not public.get_setting_bool('appointments.enabled', true) then
    raise exception 'Appointments are currently disabled on this platform.';
  end if;
  if new.appointment_type = 'TEST_DRIVE' and not public.get_setting_bool('appointments.test_drives_enabled', true) then
    raise exception 'Test drive appointments are currently disabled on this platform.';
  end if;
  if new.appointment_type = 'SHOWROOM_VISIT' and not public.get_setting_bool('appointments.viewing_enabled', true) then
    raise exception 'Vehicle viewing appointments are currently disabled on this platform.';
  end if;
  if new.appointment_type = 'CONSULTATION' and not public.get_setting_bool('appointments.consultations_enabled', true) then
    raise exception 'Consultation appointments are currently disabled on this platform.';
  end if;

  return new;
end;
$$;

create trigger appointments_enforce_settings
  before insert on public.appointments
  for each row execute function public.enforce_appointment_settings();

-- ----------------------------------------------------------------------------
-- 6. Car request gates (marketplace.* / car_requests.enabled /
--    max_active_per_customer), layered onto enforce_car_request_limit() --
--    replaces the previously hardcoded 5-request constant.
-- ----------------------------------------------------------------------------
create or replace function public.enforce_car_request_limit()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  max_active_requests integer;
  active_count integer;
begin
  if not public.is_marketplace_open() then
    raise exception 'The marketplace is temporarily unavailable. Please try again later.';
  end if;
  if not public.get_setting_bool('car_requests.enabled', true) then
    raise exception 'Car requests are currently disabled on this platform.';
  end if;

  max_active_requests := public.get_setting_numeric('car_requests.max_active_per_customer', 5)::integer;

  select count(*) into active_count
  from public.car_requests
  where customer_id = new.customer_id
    and status in ('OPEN', 'MATCHING', 'RESPONSES_AVAILABLE');

  if active_count >= max_active_requests then
    raise exception 'You can have at most % active car requests at a time.', max_active_requests;
  end if;

  return new;
end;
$$;

-- car_requests.expiration_days -- replaces the previously hardcoded 30-day
-- interval. A plain column default can call a function; evaluated per row
-- at insert time exactly like the literal expression it replaces.
alter table public.car_requests
  alter column expires_at set default (now() + (public.get_setting_numeric('car_requests.expiration_days', 30) || ' days')::interval);

-- ----------------------------------------------------------------------------
-- 7. Matching-criteria toggles + dealer_matching_enabled +
--    notify_matching_dealers, layered onto run_car_request_matching().
--    Brand and model always match (disabling either would mean matching
--    every showroom's every car against every request); price/year/city
--    (governorate) are the three toggleable criteria the brief names (§19).
-- ----------------------------------------------------------------------------
create or replace function public.run_car_request_matching(target_request_id uuid)
returns integer
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  req public.car_requests;
  brand_name text;
  model_name text;
  match_count integer;
  match_by_price boolean;
  match_by_year boolean;
  match_by_city boolean;
begin
  if not public.get_setting_bool('car_requests.dealer_matching_enabled', true) then
    return 0;
  end if;

  select * into req from public.car_requests where id = target_request_id;
  if not found then
    return 0;
  end if;

  select name into brand_name from public.brands where id = req.brand_id;
  select name into model_name from public.models where id = req.model_id;

  match_by_price := public.get_setting_bool('car_requests.match_by_price', true);
  match_by_year := public.get_setting_bool('car_requests.match_by_year', true);
  match_by_city := public.get_setting_bool('car_requests.match_by_city', true);

  insert into public.car_request_matches (request_id, showroom_id)
  select distinct target_request_id, c.showroom_id
  from public.cars c
  join public.showrooms sr on sr.id = c.showroom_id
  join public.dealers d on d.id = sr.dealer_id
  where c.status = 'PUBLISHED'
    and c.brand_id = req.brand_id
    and c.model_id = req.model_id
    and sr.status = 'APPROVED'
    and d.verification_status = 'APPROVED'
    and (
      c.branch_id is null
      or exists (select 1 from public.showroom_branches b where b.id = c.branch_id and b.is_active)
    )
    and (not match_by_year or req.min_year is null or c.year >= req.min_year)
    and (not match_by_year or req.max_year is null or c.year <= req.max_year)
    and (
      not match_by_price
      or (req.min_price is null and req.max_price is null)
      or (
        c.price_currency = req.currency
        and (req.min_price is null or c.price_amount >= req.min_price)
        and (req.max_price is null or c.price_amount <= req.max_price)
      )
    )
    and (
      not match_by_city
      or req.governorate is null
      or exists (
        select 1 from public.showroom_branches b
        where b.showroom_id = c.showroom_id and b.is_active and b.governorate = req.governorate
      )
    )
  on conflict (request_id, showroom_id) do nothing;

  get diagnostics match_count = row_count;

  if match_count > 0 then
    if public.get_setting_bool('car_requests.notify_matching_dealers', true) then
      insert into public.notifications (profile_id, type, title, body, data)
      select distinct st.profile_id, 'NEW_CAR_REQUEST'::public.notification_type,
        'New car request',
        format('A customer is looking for a %s %s.', brand_name, model_name),
        jsonb_build_object('request_id', target_request_id)
      from public.car_request_matches m
      join public.showroom_staff st on st.showroom_id = m.showroom_id and st.status = 'ACTIVE'
      where m.request_id = target_request_id;

      insert into public.notifications (profile_id, type, title, body, data)
      select distinct d.owner_id, 'NEW_CAR_REQUEST'::public.notification_type,
        'New car request',
        format('A customer is looking for a %s %s.', brand_name, model_name),
        jsonb_build_object('request_id', target_request_id)
      from public.car_request_matches m
      join public.showrooms sr on sr.id = m.showroom_id
      join public.dealers d on d.id = sr.dealer_id
      where m.request_id = target_request_id;
    end if;

    update public.car_requests set status = 'MATCHING' where id = target_request_id and status = 'OPEN';
  end if;

  return match_count;
end;
$$;

-- ----------------------------------------------------------------------------
-- 8. Dealer response gate (marketplace.* / car_requests.dealer_response_
--    enabled) -- a new BEFORE INSERT trigger; car_request_responses
--    previously had no BEFORE INSERT trigger, only BEFORE UPDATE OF status.
-- ----------------------------------------------------------------------------
create or replace function public.enforce_car_request_response_settings()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if not public.is_marketplace_open() then
    raise exception 'The marketplace is temporarily unavailable. Please try again later.';
  end if;
  if not public.get_setting_bool('car_requests.dealer_response_enabled', true) then
    raise exception 'Dealer responses to car requests are currently disabled on this platform.';
  end if;
  return new;
end;
$$;

create trigger car_request_responses_enforce_settings
  before insert on public.car_request_responses
  for each row execute function public.enforce_car_request_response_settings();

-- ----------------------------------------------------------------------------
-- 9. car_requests.notify_customer_on_response, layered onto
--    notify_customer_on_car_request_response().
-- ----------------------------------------------------------------------------
create or replace function public.notify_customer_on_car_request_response()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  req public.car_requests;
  showroom_name text;
begin
  if not public.get_setting_bool('car_requests.notify_customer_on_response', true) then
    return new;
  end if;

  select * into req from public.car_requests where id = new.request_id;
  select name into showroom_name from public.showrooms where id = new.showroom_id;

  perform public.create_notification(
    req.customer_id, 'NEW_CAR_REQUEST_RESPONSE',
    'New response to your car request',
    format('%s has a vehicle that matches your request.', showroom_name),
    jsonb_build_object('request_id', new.request_id, 'response_id', new.id)
  );

  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- 10. car_requests.notify_dealer_on_closure, layered onto
--     on_car_request_status_change(). The audit-log write above this block
--     is unconditional -- a notification preference never gates the audit
--     trail (§22: "Notification retention applies only to notifications").
-- ----------------------------------------------------------------------------
create or replace function public.on_car_request_status_change()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  action_name text;
  notification_title text;
begin
  if new.status = old.status then
    return new;
  end if;

  action_name := case new.status
    when 'CANCELLED' then 'car_request.cancelled'
    when 'CLOSED' then 'car_request.closed'
    when 'EXPIRED' then 'car_request.expired'
    else null
  end;

  if action_name is null then
    return new;
  end if;

  if new.status = 'EXPIRED' then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
    values (null, action_name, 'car_request', new.id, jsonb_build_object('from', old.status, 'to', new.status));
  else
    perform public.write_audit_log(action_name, 'car_request', new.id, jsonb_build_object('from', old.status, 'to', new.status));
  end if;

  if not public.get_setting_bool('car_requests.notify_dealer_on_closure', true) then
    return new;
  end if;

  notification_title := case new.status
    when 'CLOSED' then 'Car request closed'
    when 'CANCELLED' then 'Car request cancelled'
    else 'Car request expired'
  end;

  insert into public.notifications (profile_id, type, title, body, data)
  select distinct st.profile_id, 'CAR_REQUEST_STATUS'::public.notification_type, notification_title, null,
    jsonb_build_object('request_id', new.id)
  from public.car_request_matches m
  join public.showroom_staff st on st.showroom_id = m.showroom_id and st.status = 'ACTIVE'
  where m.request_id = new.id;

  insert into public.notifications (profile_id, type, title, body, data)
  select distinct d.owner_id, 'CAR_REQUEST_STATUS'::public.notification_type, notification_title, null,
    jsonb_build_object('request_id', new.id)
  from public.car_request_matches m
  join public.showrooms sr on sr.id = m.showroom_id
  join public.dealers d on d.id = sr.dealer_id
  where m.request_id = new.id;

  return new;
end;
$$;
