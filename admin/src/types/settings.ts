import type { CurrencyEnum, Database, Json } from './database.types';

// Hand-written to match the exact key/value shape of every row seeded by
// 20260816092200_platform_settings.sql -- not generated, since
// platform_settings.value/default_value are generically `Json` in the
// database types. Keep this file in sync by hand whenever that migration's
// seed list changes. Verified against the migration's local smoke test
// (smoke_test_platform_settings.sql) before this file was written.
//
// Per-setting enforcement status ("Enforced server-side" vs "Not yet
// backend-enforced" vs "Informational/Display-only") is intentionally not
// duplicated here -- it lives in each row's own `description` column
// (rendered directly by the settings UI) and would drift if copied.

export type PlatformSetting = Database['public']['Tables']['platform_settings']['Row'];

/**
 * The decoded (JSON.parse'd) TS type each settings.key's `value` /
 * `default_value` column holds, grouped by category in seed order.
 * `SettingKey` is derived from this map's keys, so this is the single
 * source of truth -- add a new setting here, not to a separate union.
 */
export interface SettingValueByKey {
  // General
  'general.platform_name': string;
  'general.platform_description': string;
  'general.support_email': string;
  'general.default_currency': CurrencyEnum;
  'general.default_country': string;
  'general.default_timezone': string;
  'general.date_format': 'DD/MM/YYYY' | 'MM/DD/YYYY' | 'YYYY-MM-DD';
  'general.time_format': '12h' | '24h';

  // Marketplace
  'marketplace.enabled': boolean;
  'marketplace.maintenance_mode': boolean;
  'marketplace.maintenance_message_en': string;
  'marketplace.maintenance_message_ar': string;
  'marketplace.customer_registration_enabled': boolean;
  'marketplace.dealer_registration_enabled': boolean;
  'marketplace.showroom_registration_enabled': boolean;
  'marketplace.vehicle_listings_enabled': boolean;

  // Vehicles
  'vehicles.listings_require_approval': boolean;
  'vehicles.editing_requires_reapproval': boolean;
  'vehicles.max_images': number;
  'vehicles.max_description_length': number;
  'vehicles.allowed_image_types': string[];
  'vehicles.max_image_size_mb': number;
  'vehicles.allow_used_vehicles': boolean;
  'vehicles.allow_new_vehicles': boolean;
  'vehicles.min_year': number;
  'vehicles.max_year': number;
  'vehicles.min_price': number;
  'vehicles.max_price': number;

  // Dealers
  'dealers.verification_required': boolean;
  'dealers.can_add_vehicles': boolean;
  'dealers.can_contact_customers': boolean;

  // Showrooms
  'showrooms.verification_required': boolean;
  'showrooms.approval_required': boolean;
  'showrooms.branch_creation_allowed': boolean;
  'showrooms.max_branches': number;

  // Appointments
  'appointments.enabled': boolean;
  'appointments.test_drives_enabled': boolean;
  'appointments.viewing_enabled': boolean;
  'appointments.consultations_enabled': boolean;
  'appointments.max_advance_booking_days': number;
  'appointments.min_booking_notice_hours': number;
  'appointments.cancellation_allowed': boolean;
  'appointments.rescheduling_allowed': boolean;
  'appointments.min_cancellation_notice_hours': number;
  'appointments.default_duration_test_drive_minutes': number;
  'appointments.default_duration_viewing_minutes': number;
  'appointments.default_duration_consultation_minutes': number;

  // Car Requests
  'car_requests.enabled': boolean;
  'car_requests.max_active_per_customer': number;
  'car_requests.expiration_days': number;
  'car_requests.usd_to_iqd_rate': number;
  'car_requests.dealer_matching_enabled': boolean;
  'car_requests.dealer_response_enabled': boolean;
  'car_requests.match_by_price': boolean;
  'car_requests.match_by_year': boolean;
  'car_requests.match_by_city': boolean;
  'car_requests.notify_matching_dealers': boolean;
  'car_requests.notify_customer_on_response': boolean;
  'car_requests.notify_customer_on_expiration': boolean;
  'car_requests.notify_dealer_on_closure': boolean;

  // Notifications
  'notifications.in_app_enabled': boolean;
  'notifications.retention_days': number;

  // Localization
  'localization.default_language': 'en' | 'ar';
  'localization.supported_languages': string[];
  'localization.default_direction': 'ltr' | 'rtl';

  // Security
  'security.session_duration_hours': number;
  'security.admin_session_duration_hours': number;
  'security.require_reauth_for_sensitive_actions': boolean;
}

/** Every settings.key seeded by the migration. */
export type SettingKey = keyof SettingValueByKey;

/** The 10 settings.category values, lowercased -- matches DecodedSettings' own keys. */
type SettingCategoryKey =
  | 'general'
  | 'marketplace'
  | 'vehicles'
  | 'dealers'
  | 'showrooms'
  | 'appointments'
  | 'car_requests'
  | 'notifications'
  | 'localization'
  | 'security';

/** All SettingValueByKey entries whose key starts with `${P}.`, with the prefix stripped. */
type CategoryFields<P extends SettingCategoryKey> = {
  [K in SettingKey as K extends `${P}.${infer Field}` ? Field : never]: SettingValueByKey[K];
};

export type GeneralSettings = CategoryFields<'general'>;
export type MarketplaceSettings = CategoryFields<'marketplace'>;
export type VehiclesSettings = CategoryFields<'vehicles'>;
export type DealersSettings = CategoryFields<'dealers'>;
export type ShowroomsSettings = CategoryFields<'showrooms'>;
export type AppointmentsSettings = CategoryFields<'appointments'>;
export type CarRequestsSettings = CategoryFields<'car_requests'>;
export type NotificationsSettings = CategoryFields<'notifications'>;
export type LocalizationSettings = CategoryFields<'localization'>;
export type SecuritySettings = CategoryFields<'security'>;

/** All settings decoded and grouped by category -- the shape decodeSettings() produces from getPlatformSettings()'s raw rows. */
export interface DecodedSettings {
  general: GeneralSettings;
  marketplace: MarketplaceSettings;
  vehicles: VehiclesSettings;
  dealers: DealersSettings;
  showrooms: ShowroomsSettings;
  appointments: AppointmentsSettings;
  car_requests: CarRequestsSettings;
  notifications: NotificationsSettings;
  localization: LocalizationSettings;
  security: SecuritySettings;
}

/** One item of update_platform_settings()'s `updates` jsonb array argument. */
export interface SettingUpdateInput {
  key: SettingKey;
  value: Json;
  expected_version: number;
}

/** One item of update_platform_settings()'s / reset_platform_settings()'s jsonb array return value. */
export interface SettingUpdateResult {
  key: SettingKey;
  value: Json;
  version: number;
}
