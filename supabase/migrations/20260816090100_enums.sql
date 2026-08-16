-- ============================================================================
-- Carz Iraq — Enumerated types
-- ============================================================================
-- Fixed, closed vocabularies are modeled as Postgres enums so the database
-- itself rejects invalid values (defense in depth alongside Zod validation
-- on the client). Open-ended or descriptive vocabularies stay as text.

create type public.user_role as enum (
  'SUPER_ADMIN',
  'ADMIN',
  'DEALER_OWNER',
  'DEALER_STAFF',
  'CUSTOMER'
);

create type public.profile_status as enum (
  'ACTIVE',
  'PENDING',
  'SUSPENDED',
  'DEACTIVATED'
);

create type public.dealer_verification_status as enum (
  'PENDING',
  'APPROVED',
  'REJECTED',
  'SUSPENDED'
);

create type public.showroom_status as enum (
  'DRAFT',
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'SUSPENDED'
);

create type public.staff_role as enum (
  'MANAGER',
  'SALES_AGENT'
);

create type public.staff_status as enum (
  'INVITED',
  'ACTIVE',
  'REMOVED'
);

-- Vehicle listing lifecycle (see docs/DATABASE.md for the full transition graph).
create type public.listing_status as enum (
  'DRAFT',
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'PUBLISHED',
  'RESERVED',
  'SOLD',
  'ARCHIVED'
);

create type public.condition_type as enum (
  'NEW',
  'USED',
  'CERTIFIED_PRE_OWNED'
);

create type public.fuel_type as enum (
  'PETROL',
  'DIESEL',
  'HYBRID',
  'ELECTRIC',
  'CNG',
  'OTHER'
);

create type public.transmission_type as enum (
  'MANUAL',
  'AUTOMATIC',
  'CVT',
  'SEMI_AUTOMATIC'
);

create type public.drivetrain_type as enum (
  'FWD',
  'RWD',
  'AWD',
  'FOUR_WD'
);

create type public.body_type as enum (
  'SEDAN',
  'SUV',
  'HATCHBACK',
  'COUPE',
  'CONVERTIBLE',
  'PICKUP',
  'VAN',
  'MINIVAN',
  'WAGON',
  'CROSSOVER',
  'OTHER'
);

create type public.car_feature_category as enum (
  'COMFORT',
  'SAFETY',
  'TECHNOLOGY',
  'EXTERIOR',
  'PERFORMANCE'
);

create type public.currency_code as enum (
  'IQD',
  'USD'
);

-- Iraq's 18 governorates, used for showroom branch locations.
create type public.iraq_governorate as enum (
  'BAGHDAD',
  'BASRA',
  'NINEVEH',
  'ERBIL',
  'SULAYMANIYAH',
  'DUHOK',
  'KIRKUK',
  'ANBAR',
  'NAJAF',
  'KARBALA',
  'WASIT',
  'DIYALA',
  'SALAH_AL_DIN',
  'BABIL',
  'DHI_QAR',
  'MAYSAN',
  'MUTHANNA',
  'QADISIYYAH'
);

create type public.appointment_type as enum (
  'SHOWROOM_VISIT',
  'TEST_DRIVE',
  'INSPECTION',
  'OTHER'
);

create type public.appointment_status as enum (
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'DECLINED'
);

create type public.message_type as enum (
  'TEXT',
  'IMAGE',
  'FILE',
  'SYSTEM'
);

create type public.notification_type as enum (
  'MESSAGE',
  'APPOINTMENT',
  'LISTING_STATUS',
  'FAVORITE_PRICE_DROP',
  'REPORT_UPDATE',
  'VERIFICATION',
  'SYSTEM'
);

create type public.report_target_type as enum (
  'CAR_LISTING',
  'SHOWROOM',
  'REVIEW',
  'USER'
);

create type public.report_reason as enum (
  'SPAM',
  'FRAUD',
  'MISLEADING',
  'INAPPROPRIATE_CONTENT',
  'DUPLICATE',
  'ALREADY_SOLD',
  'OTHER'
);

create type public.report_status as enum (
  'OPEN',
  'UNDER_REVIEW',
  'RESOLVED',
  'DISMISSED'
);

create type public.subscription_status as enum (
  'TRIALING',
  'ACTIVE',
  'PAST_DUE',
  'CANCELED',
  'EXPIRED'
);

create type public.payment_status as enum (
  'PENDING',
  'SUCCEEDED',
  'FAILED',
  'REFUNDED'
);

create type public.payment_method as enum (
  'CREDIT_CARD',
  'DEBIT_CARD',
  'BANK_TRANSFER',
  'ZAIN_CASH',
  'QI_CARD',
  'CASH',
  'OTHER'
);
