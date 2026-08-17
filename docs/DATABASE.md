# Carz Iraq — Database Reference

Companion to [`docs/ARCHITECTURE.md`](ARCHITECTURE.md), which explains _why_ the backend is shaped this way. This document is the _what_: every table, every constraint, the full Row Level Security matrix, every index, and the vehicle listing lifecycle. Treat it as the source of truth for the schema — if code and this document disagree, the migrations under `supabase/migrations/` (applied in filename order) are the real source of truth and this document is out of date.

## 1. How to read this document

- All 27 tables live in the `public` schema (Supabase's `auth` and `storage` schemas are used but not owned by this project — §10 covers `storage.objects`).
- Every table name, column name, and enum value below is copied verbatim from the migrations, not paraphrased, so it can be grepped straight back to `supabase/migrations/*.sql`.
- "FK →" in a column table means that column is a foreign key; the behavior noted (`cascade` / `set null` / _(no action)_) is its `ON DELETE` clause. _(no action)_ is Postgres's default when a migration doesn't specify one — it means deleting the referenced row is blocked while a reference still exists, which is the correct choice for audit-trail-style columns like `reviewed_by` (you should never be able to delete an admin's profile and silently erase who approved a listing).
- Every table has Row Level Security **enabled**; §6 is the authoritative matrix of who can do what.
- Money is always `numeric`, never `float`/`double precision` (floating point cannot represent currency exactly), stored as a plain amount plus a `currency_code` enum column next to it — see `cars.price_amount` / `price_currency` as the canonical example. Formatting (IQD has no minor unit in practice; USD does) is a client-side concern, not a schema concern.

## 2. Entity overview

| Domain                               | Tables                                                                                                 |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------ |
| Identity & access (2)                | `roles`, `profiles`                                                                                    |
| Dealer & showroom (4)                | `dealers`, `showrooms`, `showroom_branches`, `showroom_staff`                                          |
| Vehicle catalog — reference data (4) | `brands`, `models`, `car_variants`, `car_features`                                                     |
| Vehicle listings (4)                 | `cars`, `car_images`, `car_videos`, `car_feature_assignments`                                          |
| Customer interactions (7)            | `favorites`, `comparisons`, `comparison_items`, `conversations`, `messages`, `appointments`, `reviews` |
| Notifications & moderation (2)       | `notifications`, `reports`                                                                             |
| Billing (3)                          | `subscription_plans`, `subscriptions`, `payments`                                                      |
| Audit (1)                            | `audit_logs`                                                                                           |

**27 tables total.** Every primary key is a `uuid` (`gen_random_uuid()`, from the `pgcrypto` extension) except the two lookup tables that key off an existing enum: `roles.code` (`user_role`) and the composite keys on `car_feature_assignments` and `favorites`, which are junction tables with no surrogate key of their own.

## 3. Enumerated types

Fixed, closed vocabularies are Postgres enums (`supabase/migrations/20260816090100_enums.sql`) so invalid values are rejected by the database itself, independent of whether the client validated correctly. Open-ended text (names, descriptions, free-form notes) stays as `text`.

| Enum                         | Values                                                                                                                                                                                                                        |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `user_role`                  | `SUPER_ADMIN`, `ADMIN`, `DEALER_OWNER`, `DEALER_STAFF`, `CUSTOMER`                                                                                                                                                            |
| `profile_status`             | `ACTIVE`, `PENDING`, `SUSPENDED`, `DEACTIVATED`                                                                                                                                                                               |
| `dealer_verification_status` | `PENDING`, `APPROVED`, `REJECTED`, `SUSPENDED`                                                                                                                                                                                |
| `showroom_status`            | `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `REJECTED`, `SUSPENDED`                                                                                                                                                                |
| `staff_role`                 | `MANAGER`, `SALES_AGENT`                                                                                                                                                                                                      |
| `staff_status`               | `INVITED`, `ACTIVE`, `REMOVED`                                                                                                                                                                                                |
| `listing_status`             | `DRAFT`, `PENDING_REVIEW`, `APPROVED`, `REJECTED`, `PUBLISHED`, `RESERVED`, `SOLD`, `SUSPENDED`, `ARCHIVED` (§8)                                                                                                              |
| `condition_type`             | `NEW`, `USED`, `CERTIFIED_PRE_OWNED`                                                                                                                                                                                          |
| `fuel_type`                  | `PETROL`, `DIESEL`, `HYBRID`, `ELECTRIC`, `CNG`, `OTHER`                                                                                                                                                                      |
| `transmission_type`          | `MANUAL`, `AUTOMATIC`, `CVT`, `SEMI_AUTOMATIC`                                                                                                                                                                                |
| `drivetrain_type`            | `FWD`, `RWD`, `AWD`, `FOUR_WD`                                                                                                                                                                                                |
| `body_type`                  | `SEDAN`, `SUV`, `HATCHBACK`, `COUPE`, `CONVERTIBLE`, `PICKUP`, `VAN`, `MINIVAN`, `WAGON`, `CROSSOVER`, `OTHER`                                                                                                                |
| `car_feature_category`       | `COMFORT`, `SAFETY`, `TECHNOLOGY`, `EXTERIOR`, `PERFORMANCE`                                                                                                                                                                  |
| `currency_code`              | `IQD`, `USD`                                                                                                                                                                                                                  |
| `iraq_governorate`           | `BAGHDAD`, `BASRA`, `NINEVEH`, `ERBIL`, `SULAYMANIYAH`, `DUHOK`, `KIRKUK`, `ANBAR`, `NAJAF`, `KARBALA`, `WASIT`, `DIYALA`, `SALAH_AL_DIN`, `BABIL`, `DHI_QAR`, `MAYSAN`, `MUTHANNA`, `QADISIYYAH` (all 18 Iraqi governorates) |
| `appointment_type`           | `SHOWROOM_VISIT`, `TEST_DRIVE`, `INSPECTION`, `OTHER`                                                                                                                                                                         |
| `appointment_status`         | `PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`, `DECLINED`                                                                                                                                                                  |
| `message_type`               | `TEXT`, `IMAGE`, `FILE`, `SYSTEM`                                                                                                                                                                                             |
| `notification_type`          | `MESSAGE`, `APPOINTMENT`, `LISTING_STATUS`, `FAVORITE_PRICE_DROP`, `REPORT_UPDATE`, `VERIFICATION`, `SYSTEM`                                                                                                                  |
| `report_target_type`         | `VEHICLE`, `DEALER`, `SHOWROOM`, `REVIEW`, `USER`, `MESSAGE`, `APPOINTMENT`, `OTHER` (§5)                                                                                                                                     |
| `report_reason`              | `SPAM`, `FRAUD`, `MISLEADING`, `INAPPROPRIATE_CONTENT`, `DUPLICATE`, `ALREADY_SOLD`, `INCORRECT_INFORMATION`, `FAKE_LISTING`, `WRONG_PRICE`, `SUSPICIOUS_ACTIVITY`, `HARASSMENT`, `UNAUTHORIZED_ACTIVITY`, `FAKE_BUSINESS`, `POOR_CONDUCT`, `SCAM`, `OTHER` (§5)                                                                    |
| `report_status`              | `OPEN`, `UNDER_REVIEW`, `INVESTIGATING`, `RESOLVED`, `REJECTED`, `ESCALATED`, `REOPENED` (§5)                                                                                                                                 |
| `report_priority`            | `LOW`, `NORMAL`, `HIGH`, `CRITICAL` (§5)                                                                                                                                                                                       |
| `subscription_status`        | `TRIALING`, `ACTIVE`, `PAST_DUE`, `CANCELED`, `EXPIRED`                                                                                                                                                                       |
| `payment_status`             | `PENDING`, `SUCCEEDED`, `FAILED`, `REFUNDED`                                                                                                                                                                                  |
| `payment_method`             | `CREDIT_CARD`, `DEBIT_CARD`, `BANK_TRANSFER`, `ZAIN_CASH`, `QI_CARD`, `CASH`, `OTHER` (includes Iraq's two dominant local payment rails, ZainCash and Qi Card, alongside international/manual methods)                        |

## 4. Table-by-table reference

### 4.1 Identity & access

**`roles`** — descriptive metadata for each `user_role` value (bilingual label + description), so the client and any admin UI can list roles without hardcoding strings. The enum remains the source of truth for referential integrity; this table is display metadata, seeded once by its migration and not user-editable.

| Column                 | Type          | Notes           |
| ---------------------- | ------------- | --------------- |
| `code`                 | `user_role`   | Primary key     |
| `label_en`, `label_ar` | `text`        | not null        |
| `description`          | `text`        |                 |
| `created_at`           | `timestamptz` | default `now()` |

**`profiles`** — the app-facing user record extending Supabase's `auth.users`. One row per auth user, created automatically (§9's `handle_new_user()`).

| Column                     | Type             | Notes                                                                                                                                                                                                                                                                              |
| -------------------------- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | `uuid`           | PK, FK → `auth.users(id)`, cascade                                                                                                                                                                                                                                                 |
| `role`                     | `user_role`      | not null, default `CUSTOMER`, FK → `roles(code)`                                                                                                                                                                                                                                   |
| `email`                    | `text`           | Denormalized copy of `auth.users.email`, synced by `handle_new_user()` / `sync_profile_email()` (`20260816091400_profile_email.sql`) — see §9. Exists so an RLS-protected read of `profiles` can show/search email without any client needing service-role access to `auth.users`. |
| `full_name`                | `text`           |                                                                                                                                                                                                                                                                                    |
| `phone`                    | `text`           |                                                                                                                                                                                                                                                                                    |
| `avatar_url`               | `text`           |                                                                                                                                                                                                                                                                                    |
| `preferred_locale`         | `text`           | not null, default `'en'`, `check (in ('en','ar'))`                                                                                                                                                                                                                                 |
| `preferred_currency`       | `currency_code`  | not null, default `IQD`                                                                                                                                                                                                                                                            |
| `status`                   | `profile_status` | not null, default `ACTIVE` — admin-controlled ban/suspend state, independent of `auth.users`                                                                                                                                                                                       |
| `status_reason`            | `text`           | Admin-supplied context for the current status (`20260816091300_profile_status_reason.sql`), e.g. why an account was suspended. Overwritten on the next status change; also captured in that change's `audit_logs` row.                                                             |
| `last_seen_at`             | `timestamptz`    |                                                                                                                                                                                                                                                                                    |
| `created_at`, `updated_at` | `timestamptz`    |                                                                                                                                                                                                                                                                                    |

Indexes: `role`, `status`, `email`. Guarded by two triggers beyond RLS — see §5.

### 4.2 Dealer & showroom

**`dealers`** — the legal/business entity behind a `DEALER_OWNER` profile. One dealer can operate multiple showrooms.

| Column                                       | Type                         | Notes                                          |
| -------------------------------------------- | ---------------------------- | ---------------------------------------------- |
| `id`                                         | `uuid`                       | PK                                             |
| `owner_id`                                   | `uuid`                       | not null, unique, FK → `profiles(id)`, cascade |
| `business_name`                              | `text`                       | not null, `check (btrim(business_name) <> '')` |
| `business_registration_number`, `tax_number` | `text`                       |                                                |
| `verification_status`                        | `dealer_verification_status` | not null, default `PENDING`                    |
| `verification_notes`                         | `text`                       |                                                |
| `verified_by`                                | `uuid`                       | FK → `profiles(id)`, _(no action)_             |
| `verified_at`                                | `timestamptz`                |                                                |
| `created_at`, `updated_at`                   | `timestamptz`                |                                                |

**`showrooms`** — a dealer's public storefront/brand. Physical locations live separately in `showroom_branches`.

| Column                                       | Type              | Notes                                                                                                                   |
| -------------------------------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `id`                                         | `uuid`            | PK                                                                                                                      |
| `dealer_id`                                  | `uuid`            | not null, FK → `dealers(id)`, cascade                                                                                   |
| `name`                                       | `text`            | not null, non-blank check                                                                                               |
| `slug`                                       | `text`            | not null, unique, `check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')`                                                           |
| `description`, `logo_url`, `cover_image_url` | `text` / `text`   |                                                                                                                         |
| `status`                                     | `showroom_status` | not null, default `DRAFT`                                                                                               |
| `phone`, `whatsapp_number`, `email`          | `text`            |                                                                                                                         |
| `rating_average`                             | `numeric(2,1)`    | not null, default `0`, `check (between 0 and 5)` — denormalized cache, kept in sync by `refresh_showroom_rating()` (§9) |
| `rating_count`                               | `integer`         | not null, default `0`, `check (>= 0)`                                                                                   |
| `is_featured`                                | `boolean`         | not null, default `false`                                                                                               |
| `approved_by`                                | `uuid`            | FK → `profiles(id)`, _(no action)_                                                                                      |
| `approved_at`                                | `timestamptz`     |                                                                                                                         |
| `created_at`, `updated_at`                   | `timestamptz`     |                                                                                                                         |

**`showroom_branches`** — one or more physical locations per showroom.

| Column                     | Type               | Notes                                                                                                         |
| -------------------------- | ------------------ | ------------------------------------------------------------------------------------------------------------- |
| `id`                       | `uuid`             | PK                                                                                                            |
| `showroom_id`              | `uuid`             | not null, FK → `showrooms(id)`, cascade                                                                       |
| `name`                     | `text`             | not null                                                                                                      |
| `is_primary`               | `boolean`          | not null, default `false` — at most one `true` per showroom (partial unique index)                            |
| `governorate`              | `iraq_governorate` | not null                                                                                                      |
| `address_line`             | `text`             | not null                                                                                                      |
| `latitude`, `longitude`    | `numeric(9,6)`     | nullable (map pin is optional)                                                                                |
| `phone`                    | `text`             |                                                                                                               |
| `working_hours`            | `jsonb`            | not null, default `{}` — per-day open/close, e.g. `{"sun": {"open": "09:00", "close": "18:00"}, "fri": null}` |
| `is_active`                | `boolean`          | not null, default `true`                                                                                      |
| `created_at`, `updated_at` | `timestamptz`      |                                                                                                               |

**`showroom_staff`** — membership of a profile in a showroom's team. A `DEALER_STAFF` profile still needs a row here to be scoped to a _specific_ showroom (a profile's `role` alone doesn't say which showroom).

| Column                     | Type           | Notes                                   |
| -------------------------- | -------------- | --------------------------------------- |
| `id`                       | `uuid`         | PK                                      |
| `showroom_id`              | `uuid`         | not null, FK → `showrooms(id)`, cascade |
| `profile_id`               | `uuid`         | not null, FK → `profiles(id)`, cascade  |
| `staff_role`               | `staff_role`   | not null, default `SALES_AGENT`         |
| `status`                   | `staff_status` | not null, default `INVITED`             |
| `invited_by`               | `uuid`         | FK → `profiles(id)`, _(no action)_      |
| `invited_at`, `joined_at`  | `timestamptz`  |                                         |
| `created_at`, `updated_at` | `timestamptz`  | unique `(showroom_id, profile_id)`      |

### 4.3 Vehicle catalog (reference data)

Admin-managed taxonomy, kept separate from `cars` so listings share a consistent brand/model vocabulary instead of every dealer free-typing "Toyota" / "toyota" / "TOYOTA". Seeded with real brands/models — see §13.

**`brands`**: `id`, `name` (unique), `slug` (unique), `logo_url`, `is_active`, timestamps.

**`models`**: `id`, `brand_id` (FK → `brands`, cascade), `name`, `slug`, `body_type` (nullable), `is_active`, timestamps; unique `(brand_id, name)`.

**`car_variants`** — a specific trim/year/spec combination of a model (e.g. "2023 Camry SE 2.5L"). Listings _optionally_ point at a variant to inherit shared specs instead of every dealer re-entering identical engine/transmission data.

| Column                                    | Type           | Notes                                     |
| ----------------------------------------- | -------------- | ----------------------------------------- |
| `id`                                      | `uuid`         | PK                                        |
| `model_id`                                | `uuid`         | not null, FK → `models(id)`, cascade      |
| `trim`                                    | `text`         |                                           |
| `year`                                    | `integer`      | not null, `check (between 1980 and 2100)` |
| `engine_capacity_l`                       | `numeric(3,1)` | `check (> 0)`                             |
| `cylinders`, `doors`, `seats`             | `smallint`     | each `check (> 0)` where set              |
| `fuel_type`, `transmission`, `drivetrain` | enums          | nullable                                  |
| `created_at`, `updated_at`                | `timestamptz`  | unique `(model_id, trim, year)`           |

**`car_features`** — the equipment/amenity checklist (not core specs, which live directly on `cars`/`car_variants`): `id`, `name_en` (unique), `name_ar`, `category` (`car_feature_category`), `icon` (a key into the client's icon map, not a stored image), `created_at`.

### 4.4 Vehicle listings

**`cars`** — a vehicle listing published by a showroom. The heart of the schema; see §8 for its lifecycle.

| Column                                                 | Type                   | Notes                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------ | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                                                   | `uuid`                 | PK                                                                                                                                                                                                                                                                           |
| `showroom_id`                                          | `uuid`                 | not null, FK → `showrooms(id)`, cascade                                                                                                                                                                                                                                      |
| `branch_id`                                            | `uuid`                 | FK → `showroom_branches(id)`, **set null**                                                                                                                                                                                                                                   |
| `created_by`                                           | `uuid`                 | not null, FK → `profiles(id)`, _(no action)_                                                                                                                                                                                                                                 |
| `variant_id`                                           | `uuid`                 | FK → `car_variants(id)`, **set null**                                                                                                                                                                                                                                        |
| `brand_id`, `model_id`                                 | `uuid`                 | not null, FK → `brands`/`models`, _(no action)_ — denormalized off `variant_id → models → brands` so the primary search/filter path never needs a 3-way join, and a listing can exist even when its exact variant isn't yet cataloged. Kept consistent by the service layer. |
| `title`                                                | `text`                 | not null, non-blank check                                                                                                                                                                                                                                                    |
| `description`                                          | `text`                 |                                                                                                                                                                                                                                                                              |
| `condition`                                            | `condition_type`       | not null, default `USED`                                                                                                                                                                                                                                                     |
| `year`                                                 | `integer`              | not null, `check (between 1980 and 2100)`                                                                                                                                                                                                                                    |
| `mileage_km`                                           | `integer`              | not null, default `0`, `check (>= 0)`                                                                                                                                                                                                                                        |
| `price_amount`                                         | `numeric(14,2)`        | not null, `check (>= 0)`                                                                                                                                                                                                                                                     |
| `price_currency`                                       | `currency_code`        | not null, default `IQD`                                                                                                                                                                                                                                                      |
| `is_price_negotiable`                                  | `boolean`              | not null, default `true`                                                                                                                                                                                                                                                     |
| `exterior_color`, `interior_color`                     | `text`                 |                                                                                                                                                                                                                                                                              |
| `vin`                                                  | `text`                 | unique (nullable — not every used-car listing in this market has a recorded VIN)                                                                                                                                                                                             |
| `fuel_type`, `transmission`, `drivetrain`, `body_type` | enums                  | nullable (fall back to the variant's if linked)                                                                                                                                                                                                                              |
| `status`                                               | `listing_status`       | not null, default `DRAFT` (§8)                                                                                                                                                                                                                                               |
| `rejection_reason`                                     | `text`                 | reused as a general moderation-reason field: set while `status = REJECTED` or `SUSPENDED`, cleared automatically otherwise (§5)                                                                                                                                             |
| `reviewed_by`, `reviewed_at`                           | `uuid` / `timestamptz` | stamped automatically on `APPROVED`/`REJECTED` (§5)                                                                                                                                                                                                                          |
| `published_at`, `sold_at`                              | `timestamptz`          | stamped automatically on the matching transition (§5)                                                                                                                                                                                                                        |
| `view_count`, `inquiry_count`, `favorite_count`        | `integer`              | not null, default `0`, each `check (>= 0)` — denormalized counters, see §5/§9 for what keeps them in sync                                                                                                                                                                    |
| `is_featured`                                          | `boolean`              | not null, default `false`                                                                                                                                                                                                                                                    |
| `search_vector`                                        | `tsvector`             | **generated always as** `setweight(to_tsvector('simple', title), 'A') \|\| setweight(to_tsvector('simple', description), 'B')` **stored** — title ranks above description in full-text search relevance                                                                      |
| `created_at`, `updated_at`                             | `timestamptz`          |                                                                                                                                                                                                                                                                              |

**`car_images`**: `id`, `car_id` (FK → `cars`, cascade), `storage_path` (path within the `car-images` bucket, not a full URL — resolved to a URL at read time), `position`, `is_cover` (at most one `true` per car, partial unique index), `width`, `height`, `created_at`; unique `(car_id, position)`.

**`car_videos`**: same shape as `car_images` plus `thumbnail_path` and `duration_seconds` (`check (> 0)`), no `is_cover`.

**`car_feature_assignments`** — pure junction table: `(car_id, feature_id)` composite PK, both FK cascade. No timestamps; it's a set membership, not an event.

### 4.5 Customer interactions

**`favorites`** — composite PK `(profile_id, car_id)`, both FK cascade, plus `created_at`. Fully self-owned (§6). An insert/delete trigger keeps `cars.favorite_count` in sync (§9).

**`comparisons`** / **`comparison_items`** — a named collection of cars a customer is comparing (most customers will just have one, client-default-named `"Comparison"`). `comparisons`: `id`, `profile_id` (FK cascade), `name`, timestamps. `comparison_items`: `id`, `comparison_id` (FK cascade), `car_id` (FK cascade), `created_at`, unique `(comparison_id, car_id)` — ownership is derived through the parent `comparisons` row, the same pattern `car_images` uses through `cars`.

**`conversations`** — one thread between a customer and a showroom, optionally scoped to a specific car.

| Column                                               | Type          | Notes                                                                                                            |
| ---------------------------------------------------- | ------------- | ---------------------------------------------------------------------------------------------------------------- |
| `id`                                                 | `uuid`        | PK                                                                                                               |
| `customer_id`                                        | `uuid`        | not null, FK → `profiles(id)`, cascade                                                                           |
| `showroom_id`                                        | `uuid`        | not null, FK → `showrooms(id)`, cascade                                                                          |
| `car_id`                                             | `uuid`        | FK → `cars(id)`, **set null**                                                                                    |
| `last_message_at`                                    | `timestamptz` | denormalized, refreshed on every new message (§9)                                                                |
| `customer_unread_count`, `showroom_unread_count`     | `integer`     | not null, default `0`, each `check (>= 0)` — inbox badge counts, refreshed on every new message (§9)             |
| `is_archived_by_customer`, `is_archived_by_showroom` | `boolean`     | independent per-side archive flags                                                                               |
| `created_at`, `updated_at`                           | `timestamptz` | unique `(customer_id, showroom_id, car_id)` — reopening a conversation about the same car reuses the same thread |

**`messages`**

| Column               | Type                      | Notes                                                                                                                                       |
| -------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                 | `uuid`                    | PK                                                                                                                                          |
| `conversation_id`    | `uuid`                    | not null, FK → `conversations(id)`, cascade                                                                                                 |
| `sender_id`          | `uuid`                    | not null, FK → `profiles(id)`, cascade                                                                                                      |
| `message_type`       | `message_type`            | not null, default `TEXT`                                                                                                                    |
| `body`               | `text`                    | `check (body_or_attachment)`: a message must have non-blank body text or an attachment, not neither                                         |
| `attachment_url`     | `text`                    |                                                                                                                                             |
| `is_read`, `read_at` | `boolean` / `timestamptz` |                                                                                                                                             |
| `edited_at`          | `timestamptz`             |                                                                                                                                             |
| `deleted_at`         | `timestamptz`             | soft-delete ("delete for everyone"): the row stays for thread continuity, the client renders a tombstone; only the sender may set this (§5) |
| `created_at`         | `timestamptz`             |                                                                                                                                             |

**`appointments`** — customer-requested showroom visits / test drives.

| Column                                         | Type                 | Notes                                      |
| ---------------------------------------------- | -------------------- | ------------------------------------------ |
| `id`                                           | `uuid`               | PK                                         |
| `customer_id`                                  | `uuid`               | not null, FK → `profiles(id)`, cascade     |
| `showroom_id`                                  | `uuid`               | not null, FK → `showrooms(id)`, cascade    |
| `branch_id`                                    | `uuid`               | FK → `showroom_branches(id)`, **set null** |
| `car_id`                                       | `uuid`               | FK → `cars(id)`, **set null**              |
| `appointment_type`                             | `appointment_type`   | not null, default `SHOWROOM_VISIT`         |
| `status`                                       | `appointment_status` | not null, default `PENDING`                |
| `requested_at`, `scheduled_for`                | `timestamptz`        | `scheduled_for` not null                   |
| `confirmed_at`, `cancelled_at`                 | `timestamptz`        |                                            |
| `cancellation_reason`, `notes`, `dealer_notes` | `text`               |                                            |
| `handled_by`                                   | `uuid`               | FK → `profiles(id)`, _(no action)_         |
| `created_at`, `updated_at`                     | `timestamptz`        |                                            |

Status transitions here are gated by RLS only (§6), unlike `cars.status`, which additionally has a dedicated state-machine trigger (§8). This is a deliberate foundation-phase scope decision — the same trigger-based pattern can be added if a future phase needs a stricter allow-list (e.g. blocking `COMPLETED → PENDING`) than "the customer or the showroom may update their own appointment" already provides.

**`reviews`** — one review per customer per showroom (`unique (showroom_id, customer_id)`), optionally tied to a specific car: `id`, `showroom_id` (FK cascade), `customer_id` (FK cascade), `car_id` (FK **set null**), `rating` (`smallint`, `check (between 1 and 5)`), `title`, `body`, `is_published`, timestamps. An insert/update/delete trigger keeps `showrooms.rating_average`/`rating_count` in sync (§9).

### 4.6 Notifications & moderation

**`notifications`** — never insertable by end users via RLS; created server-side (triggers or, later, Edge Functions) so a client cannot forge a notification into someone else's feed.

| Column               | Type                      | Notes                                                                                                  |
| -------------------- | ------------------------- | ------------------------------------------------------------------------------------------------------ |
| `id`                 | `uuid`                    | PK                                                                                                     |
| `profile_id`         | `uuid`                    | not null, FK → `profiles(id)`, cascade                                                                 |
| `type`               | `notification_type`       | not null                                                                                               |
| `title`              | `text`                    | not null                                                                                               |
| `body`               | `text`                    |                                                                                                        |
| `data`               | `jsonb`                   | not null, default `{}` — deep-link payload, e.g. `{"conversation_id": "..."}`, shape depends on `type` |
| `is_read`, `read_at` | `boolean` / `timestamptz` |                                                                                                        |
| `created_at`         | `timestamptz`             |                                                                                                        |

**`reports`** — user-submitted moderation reports against a vehicle listing, dealer, showroom, user, message, appointment, or review. `target_type`'s value set was extended and `report_status`'s renamed/extended for the Super Admin triage workflow (Prompt 20, `20260816091700_reports_moderation.sql`) — see §5 for the full lifecycle.

| Column                            | Type                   | Notes                                                                                                                                                                                                                                              |
| --------------------------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                              | `uuid`                 | PK                                                                                                                                                                                                                                                 |
| `reporter_id`                     | `uuid`                 | not null, FK → `profiles(id)`, cascade                                                                                                                                                                                                             |
| `target_type`                     | `report_target_type`   | not null                                                                                                                                                                                                                                           |
| `target_id`                       | `uuid`                 | not null, **intentionally not a foreign key** — polymorphic (points at `cars`/`dealers`/`showrooms`/`reviews`/`profiles`/`messages`/`appointments` depending on `target_type`); integrity is enforced at the application layer since Postgres FKs can't target "one of several tables" |
| `reason`                          | `report_reason`        | not null — one flat closed vocabulary at the database level; which reasons make sense for which `target_type` is a client-side concern (`admin/src/constants/reportReasons.ts`), the same division of responsibility RLS/triggers vs. client uses everywhere else in this schema |
| `details`                         | `text`                 |                                                                                                                                                                                                                                                    |
| `status`                          | `report_status`        | not null, default `OPEN`                                                                                                                                                                                                                           |
| `priority`                        | `report_priority`      | not null, default `NORMAL` — computed server-side from `reason` on insert by `default_report_priority()` (§5); a reporter cannot self-declare urgency                                                                                             |
| `assigned_to`                     | `uuid`                 | FK → `profiles(id)`, _(no action)_ — the admin currently investigating, nullable                                                                                                                                                                  |
| `resolved_by`                     | `uuid`                 | FK → `profiles(id)`, _(no action)_                                                                                                                                                                                                                 |
| `resolution_notes`, `resolved_at` | `text` / `timestamptz` | `resolution_notes` doubles as the escalation explanation (§5) — reused, not a separate column, the same pattern `cars.rejection_reason` uses for both REJECTED and SUSPENDED                                                                     |
| `created_at`, `updated_at`        | `timestamptz`          |                                                                                                                                                                                                                                                    |

A partial unique index (`reports_no_duplicate_open_idx` on `(reporter_id, target_type, target_id, reason)` `where status not in ('RESOLVED', 'REJECTED')`) prevents the same reporter from filing unlimited duplicate reports against the same target for the same reason while an earlier one is still open, without blocking a legitimate new report once the earlier one resolves (§5).

**`report_notes`** — internal admin-only investigation notes on a report, never exposed to the reporter or the reported party through any RLS policy: `id`, `report_id` (FK → `reports`, cascade), `author_id` (FK → `profiles(id)`), `note` (`text`, non-blank check), `created_at`. Admin-only SELECT/INSERT, no UPDATE/DELETE policy for any role — append-only, the same immutability convention as `audit_logs`.

### 4.7 Billing

**`subscription_plans`** — plan tiers, seeded as platform reference data (not sample content) by their own migration: `id`, `code` (unique), `name`, `description`, `price_amount` (`numeric(10,2)`), `price_currency` (default `USD`), `billing_interval` (`check (in ('MONTHLY','YEARLY'))`), `max_active_listings`/`max_branches`/`max_staff` (nullable = unlimited), `is_active`, timestamps. Seeded rows: `FREE` (5 listings / 1 branch / 1 staff), `BASIC` (30 / 2 / 5), `PRO` (unlimited / 10 / 25).

**`subscriptions`**: `id`, `showroom_id` (FK cascade), `plan_id` (FK → `subscription_plans`, _(no action)_), `status` (`subscription_status`, default `TRIALING`), `current_period_start`/`current_period_end`, `cancel_at_period_end`, `canceled_at`, timestamps. A partial unique index enforces at most one _open_ (`TRIALING`/`ACTIVE`/`PAST_DUE`) subscription per showroom at a time.

**`payments`** — written exclusively by a trusted server context (an Edge Function verifying a payment gateway webhook, using the service role, once that's built); no client-facing insert/update path exists (§6): `id`, `subscription_id` (FK **set null**), `showroom_id` (FK cascade), `amount` (`numeric(12,2)`, `check (>= 0)`), `currency`, `method` (`payment_method`), `status` (`payment_status`, default `PENDING`), `external_reference`, `paid_at`, timestamps.

### 4.8 Audit

**`audit_logs`** — append-only accountability record for sensitive administrative actions. Deliberately separate from `notifications`: notifications are for the affected user's inbox and are ephemeral (read/dismissed); `audit_logs` is a permanent record for admins and is never surfaced to the actor or target as a notification.

| Column                     | Type            | Notes                                                                                                                                                                           |
| -------------------------- | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`                       | `uuid`          | PK                                                                                                                                                                              |
| `actor_id`                 | `uuid`          | FK → `profiles(id)`, **set null** (the log entry survives even if the actor's profile is later deleted)                                                                         |
| `action`                   | `text`          | not null — a short machine-readable verb, e.g. `dealer.verification_status_changed`, `showroom.status_changed`, `car.status_changed`, `report.resolved`, `profile.role_changed` |
| `entity_type`, `entity_id` | `text` / `uuid` | not null — same polymorphic-reference pattern as `reports.target_id`, and for the same reason                                                                                   |
| `metadata`                 | `jsonb`         | not null, default `{}` — e.g. `{"from": "PENDING", "to": "APPROVED"}`                                                                                                           |
| `created_at`               | `timestamptz`   |                                                                                                                                                                                 |

No table has an `updated_at` here and no update/delete policy exists for any role, including admins (§6, §11) — history is immutable by construction, not just by convention.

## 5. Data integrity: constraints & triggers

Every rule below is enforced **in the database**, independent of client-side Zod validation (`src/schemas/`) — the client validates for good UX (immediate feedback); the database validates because it is the actual trust boundary. A malformed or malicious request that skips the client entirely (a hand-crafted PostgREST call) still hits every one of these.

**`CHECK` constraints** (representative, not exhaustive — see §4 for the full per-table list):

- Money is never negative: `cars.price_amount >= 0`, `payments.amount >= 0`, `subscription_plans.price_amount >= 0`.
- Ratings are bounded: `reviews.rating between 1 and 5`, `showrooms.rating_average between 0 and 5`.
- Years are sane: `cars.year` / `car_variants.year` `between 1980 and 2100` (rejects both typos like `202` and implausible far-future years).
- Denormalized counters can't go negative: `cars.view_count/inquiry_count/favorite_count >= 0`, `conversations.*_unread_count >= 0` — relevant because `favorite_count`'s decrement uses `greatest(count - 1, 0)` specifically to make the constraint unreachable rather than relying on the constraint to catch a bug after the fact.
- Required text isn't just non-null, it's non-_blank_: `dealers.business_name`, `showrooms.name`, `cars.title` all have `check (btrim(x) <> '')` — a client sending `"   "` is rejected exactly like sending `""`.
- Format constraints: `showrooms.slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'` (URL-safe, no leading/trailing/double hyphens); `subscription_plans.billing_interval in ('MONTHLY', 'YEARLY')`.
- `messages`: `coalesce(btrim(body), '') <> '' or attachment_url is not null` — a message needs _something_ in it.

**Privilege-escalation-prevention triggers** — the general problem these solve: RLS's `profiles_update_own` policy correctly lets a user `UPDATE` their own row (to edit their name/avatar), but a bare row-level policy can't distinguish "changed my display name" from "changed my display name _and_ granted myself `ADMIN` in the same statement." Each of the following is a `BEFORE UPDATE OF <column>` trigger that inspects specifically the column(s) it guards and raises an exception if the caller isn't authorized to change _that_ column, layered on top of (not instead of) the table's RLS policy:

| Trigger                                     | On                            | Rule                                                                                                                                                                                                                    |
| ------------------------------------------- | ----------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `prevent_role_self_escalation`              | `profiles.role`               | Only an existing `ADMIN`/`SUPER_ADMIN` may change any profile's role.                                                                                                                                                   |
| `prevent_profile_status_abuse`              | `profiles.status`             | An admin may set any status. A user may only move their own row `ACTIVE → DEACTIVATED` (self-service account deactivation). Every other transition, including a user trying to undo an admin's `SUSPENDED`, is blocked. |
| `prevent_dealer_verification_self_approval` | `dealers.verification_status` | Only an admin may change it — a dealer cannot verify themselves.                                                                                                                                                        |
| `prevent_showroom_status_self_approval`     | `showrooms.status`            | Only an admin may move a showroom into/out of `APPROVED`/`REJECTED`/`SUSPENDED`.                                                                                                                                        |
| `prevent_message_delete_by_non_sender`      | `messages.deleted_at`         | Only the original sender may soft-delete their own message.                                                                                                                                                             |
| `validate_car_status_transition`            | `cars.status`                 | The full listing lifecycle state machine — its own section, §8.                                                                                                                                                         |
| `validate_report_status_transition`         | `reports.status`              | The report triage lifecycle state machine — detailed below. Unlike the other rows here, every caller reaching it is already admin (`reports_update_admin_only`, §6, restricts *all* report updates), so this trigger guards the state machine's sanity, not who may attempt it. |

All six share the same `auth.uid() is null → treat as trusted` rule: a `NULL` `auth.uid()` means the request came from a direct-database context (a migration, the SQL editor, a service-role Edge Function) rather than through PostgREST with an end-user JWT. There is no end-user to protect against there, and without this exception it would be impossible to ever bootstrap the first admin account or run a migration that touches these columns.

**Automatic stamping** — `validate_car_status_transition` also sets `published_at`/`sold_at`/`reviewed_by`/`reviewed_at` itself when the corresponding transition happens (§8), rather than trusting the client to send accurate timestamps; and clears `rejection_reason` back to `null` on any transition that isn't _into_ `REJECTED` or `SUSPENDED`, so a stale rejection/suspension reason can't linger and be misread after a listing is fixed and resubmitted, or restored.

**The report lifecycle** — `reports.status` (`report_status`) is a second finite-state machine alongside the vehicle one (§8), added for the Super Admin triage workflow (`20260816091700_reports_moderation.sql`):

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> UNDER_REVIEW
    UNDER_REVIEW --> INVESTIGATING
    UNDER_REVIEW --> REJECTED
    INVESTIGATING --> RESOLVED
    INVESTIGATING --> REJECTED
    INVESTIGATING --> ESCALATED
    ESCALATED --> RESOLVED
    ESCALATED --> REJECTED
    RESOLVED --> REOPENED
    REJECTED --> REOPENED
    REOPENED --> UNDER_REVIEW
```

- Entering `RESOLVED`, `REJECTED`, or `ESCALATED` **requires a non-blank `resolution_notes`** — the trigger raises if it's missing, so an admin cannot resolve, reject, or escalate a report without leaving a record of why. The column doubles as the escalation explanation too, rather than adding a fourth free-text column for what's conceptually the same "why" field.
- Entering `ESCALATED` **forces `priority` to `CRITICAL`** server-side regardless of what the client sends, the same "don't trust the client for the consequential value" pattern `validate_car_status_transition` uses for `reviewed_by`/`published_at`.
- Entering `RESOLVED`/`REJECTED` stamps `resolved_by`/`resolved_at`; entering `REOPENED` clears `resolved_by`/`resolved_at`/`resolution_notes` and re-enters the pipeline via `UNDER_REVIEW`, not straight back to `INVESTIGATING`.
- `UNDER_REVIEW → REJECTED` (skipping `INVESTIGATING`) and `REJECTED → REOPENED` are deliberate additions beyond the brief's literal graph, for the same reason `ARCHIVED → DRAFT` was added to the vehicle lifecycle (§8): an obviously-invalid report shouldn't force a redundant investigation hop, and a rejected report should still be reachable again if new evidence surfaces, rather than being a dead end.
- `default_report_priority()` (`BEFORE INSERT`) computes the initial `priority` from `reason` — `FRAUD`/`FAKE_LISTING`/`SCAM`/`HARASSMENT`/`UNAUTHORIZED_ACTIVITY`/`SUSPICIOUS_ACTIVITY` default to `HIGH`, everything else to `NORMAL`, and `CRITICAL` is never auto-assigned — only reached through a deliberate admin escalation. This is the brief's own worked examples ("fake listing → HIGH", "do not mark every report as critical") implemented as code, not just followed by convention.
- `reports_no_duplicate_open_idx` (§4.6) and this trigger are independent safeguards: the index stops a flood of identical open reports; the trigger keeps whatever reports do exist moving through a sane pipeline.

Verified against a real Postgres instance with a 17-assertion scripted test (duplicate prevention, RLS on `reports`/`report_notes`, every transition edge, the required-note guard, the forced-`CRITICAL` escalation, and the notification/audit side effects) — same methodology as every other lifecycle in this schema, see `docs/ARCHITECTURE.md` §16.

**Referential integrity exceptions** — `reports.target_id` and `audit_logs.entity_id` are deliberately **not** foreign keys (§4.6, §4.8): both are polymorphic ("this row refers to one of several possible tables depending on a sibling `_type` column"), which Postgres foreign keys cannot express directly. The alternative — a separate nullable FK column per possible target table — was rejected as worse: it would need a `CHECK` ensuring exactly one is set, add four mostly-null columns, and still not close the gap for a target type added later. Integrity here is an explicit application-layer responsibility, called out in both tables' comments.

## 6. Row Level Security policy matrix

RLS is **enabled on every table**; there is no table a client can read or write without an applicable policy — Postgres's default with RLS enabled and no matching policy is to deny, not allow. Every policy is defined in `supabase/migrations/20260816091000_rls_policies.sql` and built from a small set of reusable `SECURITY DEFINER` predicate functions in `supabase/migrations/20260816090900_rls_helpers.sql` (locked `search_path`, `STABLE`) so the same authorization logic isn't re-derived ad hoc in every policy:

| Helper                            | Meaning                                                                                                                                                                               |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `current_user_role()`             | The caller's `profiles.role`.                                                                                                                                                         |
| `is_admin()`                      | Caller's role is `ADMIN` or `SUPER_ADMIN`.                                                                                                                                            |
| `is_super_admin()`                | Caller's role is `SUPER_ADMIN`.                                                                                                                                                       |
| `owns_dealer(dealer_id)`          | Caller is that dealer's `owner_id`.                                                                                                                                                   |
| `is_showroom_member(showroom_id)` | Caller owns the dealer behind this showroom, **or** is an `ACTIVE` staff member of it (any `staff_role`).                                                                             |
| `manages_showroom(showroom_id)`   | Narrower than the above: owner, or `ACTIVE` staff **specifically with `staff_role = MANAGER`** — used for branch/staff management that a plain `SALES_AGENT` shouldn't be able to do. |

These are `SECURITY DEFINER` specifically so that a policy checking "is the caller a member of this showroom" can read `profiles`/`dealers`/`showroom_staff` on the caller's behalf without recursing into _those_ tables' own RLS (which, for a table like `profiles` that restricts self-visibility, could otherwise wrongly deny the very check meant to grant access).

Ownership in every policy below is **re-derived from `auth.uid()` through real foreign-key relationships**, never taken from a client-supplied ID column. "Does this dealer own this showroom" is answered by joining `showrooms → dealers` on `dealers.owner_id = auth.uid()`, not by trusting a `dealer_id` the request body claims.

Legend: **Public** = `anon` and `authenticated` with no further condition. _(none)_ = no policy for that operation exists for any client role, so it is impossible through the API regardless of role — only a trusted server/migration context can do it.

| Table                                                   | SELECT                                                                                                                   | INSERT                                                                       | UPDATE                                                      | DELETE                                          |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------------- |
| `roles`                                                 | Public                                                                                                                   | _(none)_                                                                     | _(none)_                                                    | _(none)_                                        |
| `profiles`                                              | Self, admin, any `DEALER_OWNER`/`DEALER_STAFF` profile¹, or a customer the caller shares a conversation/appointment with | _(none — via `handle_new_user()` only)_                                      | Self or admin²                                              | _(none — cascades from `auth.users`)_           |
| `dealers`                                               | Owner, admin, public if `APPROVED`, or member of one of its showrooms                                                    | Owner (`owner_id = auth.uid()`)                                              | Owner or admin (verification status further gated²)         | _(none)_                                        |
| `showrooms`                                             | Public if `APPROVED`, else showroom member or admin                                                                      | Dealer owner, and only as `DRAFT` unless admin                               | Manager-level member or admin (status further gated²)       | _(none)_                                        |
| `showroom_branches`                                     | Public if active branch of an `APPROVED` showroom, else member or admin                                                  | Manager-level member or admin                                                | Manager-level member or admin                               | Manager-level member or admin                   |
| `showroom_staff`                                        | Self, showroom member, or admin                                                                                          | Manager-level member or admin                                                | Self, manager-level member, or admin                        | Manager-level member or admin                   |
| `brands` / `models` / `car_variants` / `car_features`   | Public                                                                                                                   | Admin                                                                        | Admin                                                       | Admin                                           |
| `cars`                                                  | Public if `PUBLISHED`/`RESERVED`/`SOLD`, else showroom member or admin                                                   | Showroom member, `created_by = auth.uid()`, and only as `DRAFT` unless admin | Showroom member or admin (transition itself further gated³) | Showroom member **and** still `DRAFT`, or admin |
| `car_images` / `car_videos` / `car_feature_assignments` | Follows parent `cars` visibility                                                                                         | Showroom member of parent car, or admin                                      | Showroom member of parent car, or admin                     | Showroom member of parent car, or admin         |
| `favorites`                                             | Self                                                                                                                     | Self                                                                         | Self                                                        | Self                                            |
| `comparisons`                                           | Self                                                                                                                     | Self                                                                         | Self                                                        | Self                                            |
| `comparison_items`                                      | Self (via parent `comparisons.profile_id`)                                                                               | Self (via parent)                                                            | Self (via parent)                                           | Self (via parent)                               |
| `conversations`                                         | Customer party, showroom member, or admin                                                                                | Customer party or showroom member                                            | Customer party, showroom member, or admin                   | _(none)_                                        |
| `messages`                                              | Participant (customer or showroom member) of parent conversation, or admin                                               | `sender_id = auth.uid()` and a participant                                   | Participant of parent conversation⁴                         | _(none — soft-delete via UPDATE only)_          |
| `appointments`                                          | Customer, showroom member, or admin                                                                                      | Customer (`customer_id = auth.uid()`) only                                   | Customer, showroom member, or admin                         | _(none)_                                        |
| `reviews`                                               | Public if `is_published`, else the author or admin                                                                       | Author (`customer_id = auth.uid()`)                                          | Author or admin                                             | Author or admin                                 |
| `notifications`                                         | Self (`profile_id = auth.uid()`) only                                                                                    | _(none — server-side only, §9)_                                              | Self (mark read)                                            | Self (dismiss)                                  |
| `reports`                                               | Reporter or admin                                                                                                        | Reporter (`reporter_id = auth.uid()`)                                        | Admin only                                                  | _(none)_                                        |
| `subscription_plans`                                    | Public                                                                                                                   | Super admin only                                                             | Super admin only                                            | Super admin only                                |
| `subscriptions`                                         | Showroom member or admin                                                                                                 | Admin only                                                                   | Admin only                                                  | Admin only                                      |
| `payments`                                              | Showroom member or admin                                                                                                 | _(none — service role only)_                                                 | _(none — service role only)_                                | _(none — service role only)_                    |
| `audit_logs`                                            | Admin only                                                                                                               | _(none — `write_audit_log()` only, §9)_                                      | _(none — immutable)_                                        | _(none — immutable)_                            |

¹ `profiles_select` intentionally exposes any `DEALER_OWNER`/`DEALER_STAFF` profile to every authenticated user — this is what lets a customer see "Listed by [dealer name]" on a car card without a separate public-dealer-profile view. `CUSTOMER`/`ADMIN`/`SUPER_ADMIN` profiles are _not_ blanket-visible this way; a customer's profile is only visible to a showroom they're actively in a conversation or appointment with, plus themself and admins.
² Role/status/verification-status _columns_ are additionally guarded by the triggers in §5, layered on top of this row-level policy — the row-level policy alone would let a user update their own `profiles` row (for their name) without stopping them from smuggling `role = 'ADMIN'` into the same statement; the trigger closes that gap.
³ The `validate_car_status_transition` trigger (§8) further restricts _which_ status values are reachable, on top of RLS deciding _who_ may attempt an update at all.
⁴ Used for marking messages read and for the sender's own soft-delete (`deleted_at`), the latter additionally gated by `prevent_message_delete_by_non_sender` (§5) so a participant can mark things read but still cannot delete someone _else's_ message.

## 7. Indexes & query performance

Every foreign key that's a common lookup path has a plain b-tree index; the ones below are the additional/composite/specialized indexes worth calling out because they exist for a specific query pattern rather than "index every FK by default":

| Table                    | Index                                                                                                        | Supports                                                                                                                                                    |
| ------------------------ | ------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `cars`                   | `cars_public_listing_idx` on `(status, created_at desc)`                                                     | The core storefront query: "published listings, newest first"                                                                                               |
| `cars`                   | `cars_brand_model_idx` on `(brand_id, model_id)`                                                             | Brand/model filter, the most common filter combination                                                                                                      |
| `cars`                   | `cars_price_idx`, `cars_year_idx`                                                                            | Price-range and year-range filters/sort                                                                                                                     |
| `cars`                   | `cars_search_vector_idx`, **GIN** on `search_vector`                                                         | Full-text search across title/description (§4.4)                                                                                                            |
| `car_images`             | `car_images_one_cover_idx`, **unique partial** on `car_id` `where is_cover`                                  | Enforces "at most one cover image per car" _as an index_, not just application logic — a second `is_cover = true` row for the same car fails at insert time |
| `showroom_branches`      | `showroom_branches_one_primary_idx`, unique partial on `showroom_id` `where is_primary`                      | Same pattern: at most one primary branch                                                                                                                    |
| `subscriptions`          | `subscriptions_one_open_per_showroom_idx`, unique partial `where status in ('TRIALING','ACTIVE','PAST_DUE')` | At most one _open_ subscription per showroom, while still allowing unlimited historical `CANCELED`/`EXPIRED` rows                                           |
| `messages`               | `messages_conversation_id_created_at_idx`, composite                                                         | Chat pagination: "messages in this conversation, in order" is the only query pattern that matters for a chat thread                                         |
| `conversations`          | `conversations_last_message_at_idx desc`                                                                     | Inbox sorted by most-recently-active thread                                                                                                                 |
| `notifications`          | `notifications_profile_id_created_at_idx`, composite                                                         | A user's notification feed, newest first                                                                                                                    |
| `notifications`          | `notifications_unread_idx`, partial `where not is_read`                                                      | Unread badge count — small index, only touches unread rows regardless of how large the read history grows                                                   |
| `reports` / `audit_logs` | `reports_target_idx` / `audit_logs_entity_idx`, composite on `(type, id)`                                    | "All reports/audit history against this specific entity"                                                                                                    |

The `pg_trgm` extension is enabled (`supabase/migrations/20260816090000_extensions_and_functions.sql`) for fast fuzzy/`ILIKE` matching, ready for a future trigram `GIN` index on `brands.name`/`models.name` once the search-suggestions feature is built (§17 of `docs/ARCHITECTURE.md`) — it is not yet applied to any column, since nothing queries through it yet and an unused index only costs write performance.

## 8. The vehicle listing lifecycle

`cars.status` (`listing_status`) is the schema's only true finite-state machine, enforced by the `validate_car_status_transition` trigger (`BEFORE UPDATE OF status`, `supabase/migrations/20260816090500_cars.sql`, extended by `20260816091600_car_suspension.sql`) — the single source of truth for which edges exist, independent of and layered on top of the RLS policy that separately controls _who_ may attempt an `UPDATE` at all (§6).

```mermaid
stateDiagram-v2
    [*] --> DRAFT
    DRAFT --> PENDING_REVIEW
    DRAFT --> ARCHIVED
    PENDING_REVIEW --> APPROVED : admin only
    PENDING_REVIEW --> REJECTED : admin only
    PENDING_REVIEW --> DRAFT
    APPROVED --> PUBLISHED
    APPROVED --> ARCHIVED
    REJECTED --> DRAFT
    PUBLISHED --> RESERVED
    PUBLISHED --> SOLD
    PUBLISHED --> ARCHIVED
    PUBLISHED --> SUSPENDED : admin only
    RESERVED --> PUBLISHED
    RESERVED --> SOLD
    RESERVED --> ARCHIVED
    RESERVED --> SUSPENDED : admin only
    SUSPENDED --> PUBLISHED : admin only (restore)
    SOLD --> ARCHIVED
    ARCHIVED --> DRAFT : relist
```

Rules the trigger enforces, beyond just "is this edge in the allow-list":

- **`PENDING_REVIEW → APPROVED`/`REJECTED` requires an admin specifically**, even though the general `cars_update` RLS policy would otherwise let a showroom member reach any status their role can `UPDATE` at all — a dealer cannot self-approve their own listing by any client-side manipulation. This is the one place a transition-allow-list edge existing is _not_ sufficient permission on its own.
- **Entering or leaving `SUSPENDED` requires an admin specifically**, the same carve-out as approve/reject — a dealer cannot self-suspend (to dodge a pending report, say) or self-restore a listing an admin pulled. `SUSPENDED` is reachable only from the two "live" states (`PUBLISHED`, `RESERVED`); restoring always returns directly to `PUBLISHED` rather than re-entering `PENDING_REVIEW` -- suspension is a platform-rules action independent of the listing content itself, unlike a rejection, which is why it doesn't force a fresh review. `SOLD` and `ARCHIVED` cannot be suspended, since neither represents an active marketplace listing needing moderation.
- A direct-database context (`auth.uid() is null`, same rationale as §5) is treated as admin-equivalent, so migrations/seeding aren't locked out of every transition.
- Side effects are automatic, not client-supplied: entering `PUBLISHED` (from `APPROVED`) stamps `published_at`; entering `SOLD` stamps `sold_at`; entering `APPROVED`/`REJECTED` stamps `reviewed_by`/`reviewed_at`; `rejection_reason` is cleared on every transition except into `REJECTED` or `SUSPENDED` (§4.4, §5).
- `ARCHIVED → DRAFT` ("relist") is the one edge that re-enters the review pipeline from a terminal-looking state, deliberately: a dealer relisting an old archived car (price change, reappeared inventory) should go through moderation again, not silently reappear as `PUBLISHED`.
- `cars_delete` (RLS, §6) only allows a hard `DELETE` while a listing is still `DRAFT`; every other state's "removal" path is `→ ARCHIVED`, preserving history for `car_feature_assignments`/`favorites`/`reviews`/`audit_logs` referencing it instead of cascading them away. Admin can reach `ARCHIVED` directly from `APPROVED`/`PUBLISHED`/`RESERVED`/`SOLD` -- the same edges a dealer already has, since archiving is ordinary inventory upkeep, not a moderation action requiring the admin-only carve-out `SUSPENDED` needs.
- `cars_select`'s RLS allow-list (§6) only names `PUBLISHED`/`RESERVED`/`SOLD` as publicly visible, so `SUSPENDED` drops out of customer/anon visibility automatically -- no RLS change was needed when this state was added, only the transition graph and its admin-only guard.

Verified directly against a real Postgres instance, not just written and assumed correct — see §12 and `docs/ARCHITECTURE.md` §16.

## 9. Database functions reference

| Function                                                                                                                                                                                                                                        | Type                                                                         | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `set_updated_at()`                                                                                                                                                                                                                              | Generic `BEFORE UPDATE` trigger                                              | Stamps `updated_at = now()`; reused by every table with that column instead of repeating the trigger body per table.                                                                                                                                                                                                                                                                                                                                                               |
| `handle_new_user()`                                                                                                                                                                                                                             | `AFTER INSERT ON auth.users` trigger, `SECURITY DEFINER`                     | Auto-provisions a `profiles` row for every new Supabase Auth user, copying `email` alongside `role`/`full_name` (`20260816091400_profile_email.sql`). Reads an optional `role` out of the signup call's `raw_user_meta_data`, allowing self-registration as `DEALER_OWNER` or `CUSTOMER` only — anything else (including an admin role, or a malformed value) silently falls back to `CUSTOMER` rather than erroring, so a crafted signup payload can never grant elevated access. |
| `sync_profile_email()`                                                                                                                                                                                                                          | `AFTER UPDATE OF email ON auth.users` trigger, `SECURITY DEFINER`            | Keeps `profiles.email` in sync if the Auth email ever changes after signup (e.g. `supabase.auth.updateUser({ email })`).                                                                                                                                                                                                                                                                                                                                                           |
| `prevent_role_self_escalation()` / `prevent_profile_status_abuse()` / `prevent_dealer_verification_self_approval()` / `prevent_showroom_status_self_approval()` / `prevent_message_delete_by_non_sender()` / `validate_car_status_transition()` / `validate_report_status_transition()` | `BEFORE UPDATE OF <col>` triggers, `SECURITY DEFINER`                        | Column-specific guards layered on RLS — full detail in §5 and §8.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `default_report_priority()`                                                                                                                                                                                                                     | `BEFORE INSERT ON reports` trigger, `SECURITY DEFINER`                       | Computes the new report's `priority` from its `reason` — never trusts a client-supplied value (§5).                                                                                                                                                                                                                                                                                                                                                                               |
| `increment_car_view(target_car_id)`                                                                                                                                                                                                             | `SECURITY DEFINER`, granted to `anon, authenticated`                         | The _only_ write path for `cars.view_count`. Exists so an anonymous visitor viewing a listing can bump its view count without the schema needing a broad "anyone can `UPDATE` any car" RLS policy just to support one counter.                                                                                                                                                                                                                                                     |
| `refresh_car_favorite_count()`                                                                                                                                                                                                                  | `AFTER INSERT OR DELETE ON favorites` trigger                                | Keeps `cars.favorite_count` denormalized-in-sync; decrements with `greatest(count - 1, 0)` so it structurally cannot go negative.                                                                                                                                                                                                                                                                                                                                                  |
| `increment_car_inquiry_count()`                                                                                                                                                                                                                 | `AFTER INSERT ON conversations` trigger                                      | A new car-scoped conversation counts as an inquiry against that listing.                                                                                                                                                                                                                                                                                                                                                                                                           |
| `refresh_conversation_on_new_message()`                                                                                                                                                                                                         | `AFTER INSERT ON messages` trigger                                           | Updates the parent conversation's `last_message_at` and whichever side's unread counter applies, so the inbox list can sort/badge without a correlated subquery over `messages` on every render.                                                                                                                                                                                                                                                                                   |
| `refresh_showroom_rating()`                                                                                                                                                                                                                     | `AFTER INSERT OR UPDATE OR DELETE ON reviews` trigger                        | Recomputes `showrooms.rating_average`/`rating_count` from currently-published reviews.                                                                                                                                                                                                                                                                                                                                                                                             |
| `create_notification(...)`                                                                                                                                                                                                                      | `SECURITY DEFINER` helper                                                    | Shared insert helper so every server-side notification-creation call site (below) doesn't repeat the same `INSERT`.                                                                                                                                                                                                                                                                                                                                                                |
| `notify_on_new_message()`                                                                                                                                                                                                                       | `AFTER INSERT ON messages` trigger                                           | Fans a `MESSAGE` notification out to every `ACTIVE` staff member + the owner (if a customer sent it) or to the customer (if the showroom sent it).                                                                                                                                                                                                                                                                                                                                 |
| `notify_on_car_status_change()`                                                                                                                                                                                                                 | `AFTER UPDATE OF status ON cars` trigger                                     | Notifies the listing's creator when it's `APPROVED`, `REJECTED`, `SUSPENDED`, or `PUBLISHED` -- disambiguating an ordinary post-approval publish from a `SUSPENDED → PUBLISHED` restore, which land on the same `new.status` but get different notification text.                                                                                                                                                                                                                |
| `notify_on_dealer_verification_change()`                                                                                                                                                                                                        | `AFTER UPDATE OF verification_status ON dealers` trigger                     | Notifies the dealer's `owner_id` (type `VERIFICATION`) whenever an admin approves, rejects, suspends, or reactivates the dealer.                                                                                                                                                                                                                                                                                                                                                  |
| `notify_on_showroom_status_change()`                                                                                                                                                                                                            | `AFTER UPDATE OF status ON showrooms` trigger                                | Notifies the owning dealer's `owner_id` (type `SYSTEM`, resolved via the showroom's `dealer_id`) whenever an admin approves, rejects, or suspends the showroom.                                                                                                                                                                                                                                                                                                                   |
| `notify_on_report_created()`                                                                                                                                                                                                                    | `AFTER INSERT ON reports` trigger                                            | Notifies the reporter (type `REPORT_UPDATE`) that their report was received.                                                                                                                                                                                                                                                                                                                                                                                                       |
| `notify_on_report_status_change()`                                                                                                                                                                                                              | `AFTER UPDATE OF status ON reports` trigger                                  | Notifies the reporter (type `REPORT_UPDATE`) when a report reaches `RESOLVED` or `REJECTED` — status only, never `resolution_notes` or which admin acted (§35 of the Super Admin brief).                                                                                                                                                                                                                                                                                          |
| `notify_on_report_assignment()`                                                                                                                                                                                                                 | `AFTER UPDATE OF assigned_to ON reports` trigger                             | Notifies the newly-assigned admin (type `SYSTEM`). The only admin-facing report notification built this phase — see `docs/ARCHITECTURE.md` §17 for what's deferred.                                                                                                                                                                                                                                                                                                               |
| `can_manage_car_media(check_car_id)`                                                                                                                                                                                                            | `SECURITY DEFINER`, storage-specific                                         | Resolves a `car-images`/`car-videos` object path's leading `{car_id}` segment back to "does the caller manage the showroom this car belongs to" (§10).                                                                                                                                                                                                                                                                                                                             |
| `write_audit_log(...)` / `audit_*_change()`                                                                                                                                                                                                     | `SECURITY DEFINER` helper + one `AFTER UPDATE`/`AFTER INSERT` trigger per moderation action | Appends to `audit_logs` (§11) whenever a dealer's verification status, a showroom's status, a car's status, a report's status/assignment/priority, a report note, or a profile's role/status changes — wired alongside, not instead of, each action's own `BEFORE` guard trigger.                                                                                                                                                                                   |

All `SECURITY DEFINER` functions above set an explicit `search_path = public, pg_temp` — without this, a `SECURITY DEFINER` function is a well-known Postgres privilege-escalation vector (a caller able to influence the session's `search_path` could get the function to resolve an identifier to an attacker-controlled object instead of the intended one); locking it removes that class of attack entirely.

## 10. Storage buckets & policies

Four public-read buckets (`supabase/migrations/20260816091100_storage.sql`), each with a `{owning_id}/{filename}` path convention:

| Bucket            | Size limit | MIME types                              | `{owning_id}` is       |
| ----------------- | ---------- | --------------------------------------- | ---------------------- |
| `avatars`         | 5 MB       | `image/jpeg`, `image/png`, `image/webp` | the profile's own `id` |
| `showroom-images` | 10 MB      | same as above                           | a `showrooms.id`       |
| `car-images`      | 10 MB      | same as above                           | a `cars.id`            |
| `car-videos`      | 100 MB     | `video/mp4`, `video/quicktime`          | a `cars.id`            |

All four are **public-read, ownership-scoped write** — anyone browsing the marketplace is meant to see listing photos and avatars (a signed-URL scheme would add friction without adding real privacy for public marketplace content), but only the owner (or, for showroom/car buckets, a showroom member/admin via the same `is_showroom_member()`/`can_manage_car_media()` predicates used for table RLS, §6/§9) can insert, update, or delete. Ownership is checked by parsing the object path's leading folder segment (`storage.foldername(name)[1]`) back to a real row, exactly the same "re-derive from a relationship, don't trust a client-asserted ID" principle §6 uses everywhere else — a request to write to `car-images/<some-other-dealer's-car-id>/photo.jpg` is rejected because `can_manage_car_media()` checks the _caller's actual membership_ of the showroom that specific car belongs to, not anything the request itself claims.

## 11. Audit logging

Covered fully in §4.8 and §9. The short version: eight triggers (`dealers`, `showrooms`, `cars`, `reports` status/assignment/priority, `report_notes` inserts, `profiles`) write an `audit_logs` row whenever a sensitive state change happens, using the same `SECURITY DEFINER` pattern as every other privileged write in this schema so client roles never need direct `INSERT` access to write history — and, symmetrically, never get `UPDATE`/`DELETE` access either, so the history they can't forge also can't be erased.

## 12. Migration & validation strategy

Migrations live in `supabase/migrations/`, numbered by timestamp prefix (`20260816090000` ... `20260816091700`) and applied strictly in that order — each file assumes everything before it already exists (e.g. RLS policies assume every table already exists; storage policies assume `is_showroom_member()` already exists). This project has no live Supabase project to develop against, so "written and hoped correct" wasn't an acceptable bar for a schema this security-sensitive. Instead, every migration in this repository was validated against a **real local Postgres 16 instance**:

1. Minimal stub `auth` and `storage` schemas (just enough surface — `auth.users`, `auth.uid()`, `storage.objects`, `storage.foldername()` — for the real migrations to apply unmodified; Supabase itself provides the real versions of these in production).
2. Every migration file applied in order, `ON_ERROR_STOP` — a failure at any file is a hard stop, not a skipped step.
3. A scripted set of **positive and negative authorization tests**, impersonating each role in turn (via `SET LOCAL request.jwt.claims`, the same mechanism PostgREST uses) and asserting both that legitimate actions succeed _and_ that specific unauthorized actions are actually rejected — a customer attempting to self-approve a listing, a dealer attempting to read another showroom's `DRAFT` inventory, a user attempting to grant themselves `ADMIN` through `profiles_update_own`, etc.

This process caught two real bugs before they reached this repository: the role-self-escalation trigger initially blocked the trusted-context path needed to bootstrap the _first_ admin account (fixed by the `auth.uid() is null → trusted` exception used throughout §5/§8/§9), and an early version of the test harness itself misused `SET LOCAL` in a way that made a test pass for the wrong reason. Full narrative in `docs/ARCHITECTURE.md` §16.

`src/types/database.types.ts` is generated from the schema (`npm run db:types`, once linked to a real Supabase project) rather than hand-written, so the TypeScript types cannot silently drift from the actual database.

## 13. Seed data policy

Two categories of seed data exist, and this project draws a hard line between them:

- **Fixed platform reference data** — `roles` (5 rows) and `subscription_plans` (`FREE`/`BASIC`/`PRO`) are seeded directly inside their own migrations (`20260816090200_roles_and_profiles.sql`, `20260816090800_billing.sql`). These aren't "sample" content; they're configuration the platform cannot function without, so they ship with the schema itself.
- **Optional catalog data** — `supabase/seed.sql` seeds real car brands (12), real model names per brand (54), and a common equipment checklist (19 `car_features`) — genuine reference data every deployment needs to be useful on day one, the same list any car marketplace ships with. It is separate from the migrations (loaded manually, see the file header) because, unlike `roles`/`subscription_plans`, a deployment could reasonably want a different or larger catalog, and it's re-runnable/idempotent (`ON CONFLICT DO NOTHING` throughout) rather than a one-time migration step.

**Never seeded, in either category: users, dealers, showrooms, listings, conversations, reviews, or any other row that implies a real person, business, or transaction.** This was an explicit requirement from the first specification prompt ("do not create fake production data... do not place real customer information in seed files") and is honored throughout — there is no `INSERT` anywhere in this schema that fabricates a car listing, a dealer account, or a customer. Every one of those must come from a real Supabase Auth sign-up and real subsequent activity against the real RLS-protected API, exactly like production. This is also why the fully-wired vertical slice (`docs/ARCHITECTURE.md` §1) reads real (empty, until someone signs up and a dealer lists a car) data rather than a mocked feed — an empty state is an honest state; a fabricated one isn't.
