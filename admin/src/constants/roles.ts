/**
 * Mirrors the `user_role` Postgres enum (supabase/migrations/20260816090100_enums.sql).
 * Same source-of-truth convention as the mobile app's src/constants/roles.ts.
 */
export const USER_ROLES = [
  'SUPER_ADMIN',
  'ADMIN',
  'DEALER_OWNER',
  'DEALER_STAFF',
  'CUSTOMER',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export const ADMIN_ROLES: readonly UserRole[] = ['SUPER_ADMIN', 'ADMIN'];

export function isAdminRole(role: UserRole | null | undefined): boolean {
  return !!role && ADMIN_ROLES.includes(role);
}

/**
 * Only SUPER_ADMIN may sign in to the desktop app -- see
 * docs/ARCHITECTURE.md's "Two-client backend architecture": ADMIN and
 * SUPER_ADMIN both currently use the mobile app's lightweight (customer)/
 * (admin) moderation surface, and SUPER_ADMIN additionally gets this
 * desktop app. A plain ADMIN account is denied here, not silently
 * downgraded, so there is exactly one place ("can this session use the
 * desktop app at all") that decision is made.
 */
export function isSuperAdminRole(role: UserRole | null | undefined): boolean {
  return role === 'SUPER_ADMIN';
}
