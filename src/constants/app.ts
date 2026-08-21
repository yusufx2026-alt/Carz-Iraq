export const APP_NAME = 'Carz Iraq';

export const APP_SCHEME = 'carziraq';

<<<<<<< HEAD
=======
/** No in-app ticketing system exists -- "Contact Support" opens the device's mail client. */
export const SUPPORT_EMAIL = 'support@carziraq.com';

/** UI-side cap for the image picker, matching vehicles.max_images' seeded default (20) -- enforce_vehicle_image_limit() is the real, authoritative limit; this just keeps the picker from letting a dealer select far more than the server will ever accept. */
export const MAX_CAR_IMAGES = 20;

/** Keys used by React Hook Form / Zustand persist storage, centralized to avoid typos scattered across the app. */
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
export const STORAGE_KEYS = {
  authSession: 'carz-iraq/auth-session',
  locale: 'carz-iraq/locale',
  theme: 'carz-iraq/theme',
<<<<<<< HEAD
  guest: 'carz-iraq/guest',
  guestBannerDismissed: 'carz-iraq/guest-banner-dismissed',
=======
  onboarding: 'carz-iraq/onboarding',
  location: 'carz-iraq/location',
  recentlyViewed: 'carz-iraq/recently-viewed',
  recentSearches: 'carz-iraq/recent-searches',
  notificationPreferences: 'carz-iraq/notification-preferences',
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
} as const;

export const IRAQ_GOVERNORATES = [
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
  'QADISIYYAH',
] as const;

export type IraqGovernorate = (typeof IRAQ_GOVERNORATES)[number];
