/** Mirrors enums in supabase/migrations/*.sql -- see docs/DATABASE.md for the full lifecycle diagram. */

export const PROFILE_STATUSES = ['ACTIVE', 'PENDING', 'SUSPENDED', 'DEACTIVATED'] as const;
export type ProfileStatus = (typeof PROFILE_STATUSES)[number];

export const LISTING_STATUSES = [
  'DRAFT',
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'PUBLISHED',
  'RESERVED',
  'SOLD',
  'SUSPENDED',
  'ARCHIVED',
] as const;
export type ListingStatus = (typeof LISTING_STATUSES)[number];

/** Statuses a car listing is visible in to the public (anon/customer) storefront. */
export const PUBLIC_LISTING_STATUSES: readonly ListingStatus[] = ['PUBLISHED', 'RESERVED', 'SOLD'];

export const DEALER_VERIFICATION_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
] as const;
export type DealerVerificationStatus = (typeof DEALER_VERIFICATION_STATUSES)[number];

export const SHOWROOM_STATUSES = [
  'DRAFT',
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED',
  'SUSPENDED',
] as const;
export type ShowroomStatus = (typeof SHOWROOM_STATUSES)[number];

export const APPOINTMENT_STATUSES = [
  'PENDING',
  'CONFIRMED',
  'COMPLETED',
  'CANCELLED',
  'DECLINED',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_TYPES = ['SHOWROOM_VISIT', 'TEST_DRIVE', 'INSPECTION', 'OTHER'] as const;
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];

export const REPORT_STATUSES = ['OPEN', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED'] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_REASONS = [
  'SPAM',
  'FRAUD',
  'MISLEADING',
  'INAPPROPRIATE_CONTENT',
  'DUPLICATE',
  'ALREADY_SOLD',
  'OTHER',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_TARGET_TYPES = ['CAR_LISTING', 'SHOWROOM', 'REVIEW', 'USER'] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const CONDITION_TYPES = ['NEW', 'USED', 'CERTIFIED_PRE_OWNED'] as const;
export type ConditionType = (typeof CONDITION_TYPES)[number];

export const FUEL_TYPES = ['PETROL', 'DIESEL', 'HYBRID', 'ELECTRIC', 'CNG', 'OTHER'] as const;
export type FuelType = (typeof FUEL_TYPES)[number];

export const TRANSMISSION_TYPES = ['MANUAL', 'AUTOMATIC', 'CVT', 'SEMI_AUTOMATIC'] as const;
export type TransmissionType = (typeof TRANSMISSION_TYPES)[number];

export const DRIVETRAIN_TYPES = ['FWD', 'RWD', 'AWD', 'FOUR_WD'] as const;
export type DrivetrainType = (typeof DRIVETRAIN_TYPES)[number];

export const BODY_TYPES = [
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
  'OTHER',
] as const;
export type BodyType = (typeof BODY_TYPES)[number];

export const NOTIFICATION_TYPES = [
  'MESSAGE',
  'APPOINTMENT',
  'LISTING_STATUS',
  'FAVORITE_PRICE_DROP',
  'REPORT_UPDATE',
  'VERIFICATION',
  'SYSTEM',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const PAYMENT_METHODS = [
  'CREDIT_CARD',
  'DEBIT_CARD',
  'BANK_TRANSFER',
  'ZAIN_CASH',
  'QI_CARD',
  'CASH',
  'OTHER',
] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];
