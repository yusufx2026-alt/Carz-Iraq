import {
  Bell,
  Building2,
  Calendar,
  Car,
  Globe,
  MessageSquare,
  Settings as SettingsIcon,
  ShieldCheck,
  Store,
  Warehouse,
  type LucideIcon,
} from 'lucide-react';

import type { SettingCategoryEnum } from '@/types/database.types';
import type { SettingKey } from '@/types/settings';

// Presentation-only metadata: display order and icons for the Settings UI.
// Not a second source of truth for what settings exist -- every key below
// must also exist in admin/src/types/settings.ts's SettingValueByKey (a
// stray or missing key here would only affect display order/grouping, never
// what update_platform_settings() itself accepts). Order matches Prompt 25
// §2's own navigation tree and each category's own field listing (§5,
// §9-§26), not the database's alphabetical `order('key')`.

export const SETTINGS_CATEGORY_ORDER: SettingCategoryEnum[] = [
  'GENERAL',
  'MARKETPLACE',
  'VEHICLES',
  'DEALERS',
  'SHOWROOMS',
  'APPOINTMENTS',
  'CAR_REQUESTS',
  'NOTIFICATIONS',
  'LOCALIZATION',
  'SECURITY',
];

export const SETTINGS_CATEGORY_ICONS: Record<SettingCategoryEnum, LucideIcon> = {
  GENERAL: SettingsIcon,
  MARKETPLACE: Store,
  VEHICLES: Car,
  DEALERS: Building2,
  SHOWROOMS: Warehouse,
  APPOINTMENTS: Calendar,
  CAR_REQUESTS: MessageSquare,
  NOTIFICATIONS: Bell,
  LOCALIZATION: Globe,
  SECURITY: ShieldCheck,
};

/** profile.ts-style category->route-slug mapping (lowercase, used in /settings/:category URLs). */
export function categoryToSlug(category: SettingCategoryEnum): string {
  return category.toLowerCase();
}

export function slugToCategory(slug: string): SettingCategoryEnum | null {
  const upper = slug.toUpperCase();
  return SETTINGS_CATEGORY_ORDER.includes(upper as SettingCategoryEnum)
    ? (upper as SettingCategoryEnum)
    : null;
}

export const SETTINGS_FIELD_ORDER: Record<SettingCategoryEnum, SettingKey[]> = {
  GENERAL: [
    'general.platform_name',
    'general.platform_description',
    'general.support_email',
    'general.default_currency',
    'general.default_country',
    'general.default_timezone',
    'general.date_format',
    'general.time_format',
  ],
  MARKETPLACE: [
    'marketplace.enabled',
    'marketplace.maintenance_mode',
    'marketplace.maintenance_message_en',
    'marketplace.maintenance_message_ar',
    'marketplace.customer_registration_enabled',
    'marketplace.dealer_registration_enabled',
    'marketplace.showroom_registration_enabled',
    'marketplace.vehicle_listings_enabled',
  ],
  VEHICLES: [
    'vehicles.listings_require_approval',
    'vehicles.editing_requires_reapproval',
    'vehicles.max_images',
    'vehicles.max_description_length',
    'vehicles.allowed_image_types',
    'vehicles.max_image_size_mb',
    'vehicles.allow_used_vehicles',
    'vehicles.allow_new_vehicles',
    'vehicles.min_year',
    'vehicles.max_year',
    'vehicles.min_price',
    'vehicles.max_price',
  ],
  DEALERS: [
    'dealers.verification_required',
    'dealers.can_add_vehicles',
    'dealers.can_contact_customers',
  ],
  SHOWROOMS: [
    'showrooms.verification_required',
    'showrooms.approval_required',
    'showrooms.branch_creation_allowed',
    'showrooms.max_branches',
  ],
  APPOINTMENTS: [
    'appointments.enabled',
    'appointments.test_drives_enabled',
    'appointments.viewing_enabled',
    'appointments.consultations_enabled',
    'appointments.max_advance_booking_days',
    'appointments.min_booking_notice_hours',
    'appointments.cancellation_allowed',
    'appointments.rescheduling_allowed',
    'appointments.min_cancellation_notice_hours',
    'appointments.default_duration_test_drive_minutes',
    'appointments.default_duration_viewing_minutes',
    'appointments.default_duration_consultation_minutes',
  ],
  CAR_REQUESTS: [
    'car_requests.enabled',
    'car_requests.max_active_per_customer',
    'car_requests.expiration_days',
    'car_requests.dealer_matching_enabled',
    'car_requests.dealer_response_enabled',
    'car_requests.match_by_price',
    'car_requests.match_by_year',
    'car_requests.match_by_city',
    'car_requests.notify_matching_dealers',
    'car_requests.notify_customer_on_response',
    'car_requests.notify_customer_on_expiration',
    'car_requests.notify_dealer_on_closure',
  ],
  NOTIFICATIONS: ['notifications.in_app_enabled', 'notifications.retention_days'],
  LOCALIZATION: [
    'localization.default_language',
    'localization.supported_languages',
    'localization.default_direction',
  ],
  SECURITY: [
    'security.session_duration_hours',
    'security.admin_session_duration_hours',
    'security.require_reauth_for_sensitive_actions',
  ],
};

/** Keys that must not take effect silently -- Save on a category containing one of these shows a ConfirmDialog first (Prompt 25 §10). */
export const SETTINGS_REQUIRING_SAVE_CONFIRMATION: ReadonlySet<SettingKey> = new Set<SettingKey>([
  'marketplace.maintenance_mode',
]);

/** e.g. 'vehicles.max_images' -> 'vehicles_max_images', for deriving i18n keys from a SettingKey. */
export function settingI18nKey(key: SettingKey): string {
  return key.replace('.', '_');
}
