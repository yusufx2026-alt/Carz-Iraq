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
  'RESCHEDULED',
  'COMPLETED',
  'CANCELLED',
  'DECLINED',
  'NO_SHOW',
] as const;
export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export const APPOINTMENT_TYPES = [
  'SHOWROOM_VISIT',
  'TEST_DRIVE',
  'INSPECTION',
  'CONSULTATION',
  'OTHER',
] as const;
export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];

export const REPORT_STATUSES = [
  'OPEN',
  'UNDER_REVIEW',
  'INVESTIGATING',
  'RESOLVED',
  'REJECTED',
  'ESCALATED',
  'REOPENED',
] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const REPORT_REASONS = [
  'SPAM',
  'FRAUD',
  'MISLEADING',
  'INAPPROPRIATE_CONTENT',
  'DUPLICATE',
  'ALREADY_SOLD',
  'INCORRECT_INFORMATION',
  'FAKE_LISTING',
  'WRONG_PRICE',
  'SUSPICIOUS_ACTIVITY',
  'HARASSMENT',
  'UNAUTHORIZED_ACTIVITY',
  'FAKE_BUSINESS',
  'POOR_CONDUCT',
  'SCAM',
  'OTHER',
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_TARGET_TYPES = [
  'VEHICLE',
  'DEALER',
  'SHOWROOM',
  'REVIEW',
  'USER',
  'MESSAGE',
  'APPOINTMENT',
  'OTHER',
] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'] as const;
export type ReportPriority = (typeof REPORT_PRIORITIES)[number];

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
  'NEW_DEALER',
  'NEW_SHOWROOM',
  'NEW_VEHICLE_SUBMISSION',
  'NEW_REPORT',
  'CRITICAL_REPORT',
  'APPOINTMENT_CONFLICT',
  'SYSTEM_ALERT',
  'SYSTEM_ANNOUNCEMENT',
  'NEW_CAR_REQUEST',
  'NEW_CAR_REQUEST_RESPONSE',
  'CAR_REQUEST_STATUS',
] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export const NOTIFICATION_PRIORITIES = ['LOW', 'NORMAL', 'HIGH', 'CRITICAL'] as const;
export type NotificationPriority = (typeof NOTIFICATION_PRIORITIES)[number];

export const NOTIFICATION_AUDIENCES = [
  'ALL_USERS',
  'CUSTOMERS',
  'DEALERS',
  'SPECIFIC_USER',
  'SPECIFIC_DEALER',
] as const;
export type NotificationAudience = (typeof NOTIFICATION_AUDIENCES)[number];

export const CAR_REQUEST_STATUSES = [
  'OPEN',
  'MATCHING',
  'RESPONSES_AVAILABLE',
  'CLOSED',
  'EXPIRED',
  'CANCELLED',
] as const;
export type CarRequestStatus = (typeof CAR_REQUEST_STATUSES)[number];

export const CAR_REQUEST_RESPONSE_STATUSES = [
  'SENT',
  'VIEWED',
  'ACCEPTED',
  'DECLINED',
  'WITHDRAWN',
] as const;
export type CarRequestResponseStatus = (typeof CAR_REQUEST_RESPONSE_STATUSES)[number];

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

export const PAYMENT_STATUSES = ['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const SUBSCRIPTION_STATUSES = [
  'TRIALING',
  'ACTIVE',
  'PAST_DUE',
  'SUSPENDED',
  'CANCELED',
  'EXPIRED',
] as const;
export type SubscriptionStatus = (typeof SUBSCRIPTION_STATUSES)[number];
