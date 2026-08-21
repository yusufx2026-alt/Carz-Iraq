export const APP_NAME = 'Carz Iraq';

export const APP_SCHEME = 'carziraq';

export const STORAGE_KEYS = {
  authSession: 'carz-iraq/auth-session',
  locale: 'carz-iraq/locale',
  theme: 'carz-iraq/theme',
  guest: 'carz-iraq/guest',
  guestBannerDismissed: 'carz-iraq/guest-banner-dismissed',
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
