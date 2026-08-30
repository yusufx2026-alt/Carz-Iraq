/**
 * Mirrors the `iraq_governorate` Postgres enum. database.types.ts types
 * governorate columns as plain `string` (no generated TS union exists for
 * this enum there yet), so this is the typed vocabulary for translating one
 * -- same source-of-truth convention as the mobile app's src/constants/app.ts.
 */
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
