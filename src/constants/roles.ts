/**
 * Mirrors the `user_role` Postgres enum (supabase/migrations/20260816090100_enums.sql).
 * This array is the single source of truth on the client: types, Zod schemas,
 * and role-comparison logic all derive from it instead of re-declaring the
 * role list. Display labels are NOT stored here -- they go through i18n
 * (`roles.<ROLE>`) since they are user-facing strings.
 */
export const USER_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'DEALER',
  'DEALER_OWNER',
  'DEALER_STAFF',
  'CUSTOMER',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ADMIN_ROLES: readonly UserRole[] = ['SUPER_ADMIN', 'ADMIN'];
export const DEALER_ROLES: readonly UserRole[] = ['DEALER', 'DEALER_OWNER', 'DEALER_STAFF'];

export function isAdminRole(role: UserRole | null | undefined): boolean {
  return !!role && ADMIN_ROLES.includes(role);
}

export function isDealerRole(role: UserRole | null | undefined): boolean {
  return !!role && DEALER_ROLES.includes(role);
}

/** Which top-level app area (route group) a role lands in after auth. */
export function roleToAppArea(role: UserRole | null | undefined): 'customer' | 'dealer' | 'admin' {
  if (isAdminRole(role)) return 'admin';
  if (isDealerRole(role)) return 'dealer';
  return 'customer';
}
