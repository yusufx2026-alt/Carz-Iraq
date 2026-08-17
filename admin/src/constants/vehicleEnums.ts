/**
 * Small, bounded enum value lists needed to populate filter dropdowns.
 * Mirrors supabase/migrations/20260816090100_enums.sql -- same convention
 * as the mobile app's src/constants/statuses.ts, kept as its own copy for
 * the same reason database.types.ts is: admin/ is a fully independent
 * package that never imports from the mobile app's src/.
 */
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

export const FUEL_TYPES = ['PETROL', 'DIESEL', 'HYBRID', 'ELECTRIC', 'CNG', 'OTHER'] as const;

export const TRANSMISSION_TYPES = ['MANUAL', 'AUTOMATIC', 'CVT', 'SEMI_AUTOMATIC'] as const;
