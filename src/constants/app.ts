export const APP_NAME = 'Carz Iraq';

export const APP_SCHEME = 'carziraq';

/** Keys used by React Hook Form / Zustand persist storage, centralized to avoid typos scattered across the app. */
export const STORAGE_KEYS = {
  authSession: 'carz-iraq/auth-session',
  locale: 'carz-iraq/locale',
  theme: 'carz-iraq/theme',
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
