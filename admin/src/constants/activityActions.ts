/**
 * Centralizes how the Activity/Audit pages present audit_logs rows --
 * mirrors the REASONS_BY_TARGET_TYPE convention (reportReasons.ts): one
 * shared lookup, not re-derived per component. audit_logs is the single
 * underlying table for both pages (docs/DATABASE.md §9); Activity reads it
 * broadly, Audit filters it down to AUDIT_ACTIONS.
 */

export type ActivityCategory =
  | 'USER'
  | 'DEALER'
  | 'SHOWROOM'
  | 'VEHICLE'
  | 'APPOINTMENT'
  | 'CAR_REQUEST'
  | 'REPORT'
  | 'NOTIFICATION'
  | 'AUTHENTICATION'
  | 'SYSTEM';

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'USER',
  'DEALER',
  'SHOWROOM',
  'VEHICLE',
  'APPOINTMENT',
  'CAR_REQUEST',
  'REPORT',
  'NOTIFICATION',
  'AUTHENTICATION',
  'SYSTEM',
];

/** entity_type -> category. 'profile' splits on the action prefix since it covers both account-management and admin-auth events. */
export function categoryForEntry(entityType: string, action: string): ActivityCategory {
  if (entityType === 'profile') return action.startsWith('auth.') ? 'AUTHENTICATION' : 'USER';
  switch (entityType) {
    case 'dealer':
      return 'DEALER';
    case 'showroom':
      return 'SHOWROOM';
    case 'car':
      return 'VEHICLE';
    case 'appointment':
      return 'APPOINTMENT';
    case 'car_request':
    case 'car_request_response':
      return 'CAR_REQUEST';
    case 'report':
      return 'REPORT';
    case 'system_notification':
      return 'NOTIFICATION';
    case 'platform_setting':
      return 'SYSTEM';
    default:
      return 'SYSTEM';
  }
}

export type ActorType =
  'CUSTOMER' | 'DEALER_OWNER' | 'DEALER_STAFF' | 'ADMIN' | 'SUPER_ADMIN' | 'SYSTEM';

/** actor_id is null exactly for a trusted direct-database context (a migration, seed, or the SQL editor) -- see every trigger's own `auth.uid() is null` carve-out, docs/DATABASE.md §5. */
export function actorTypeForEntry(actorRole: string | null): ActorType {
  return (actorRole as ActorType | null) ?? 'SYSTEM';
}

/**
 * The security-sensitive subset the Audit page filters audit_logs down to
 * (Prompt 22 §25). setting.updated/setting.reset are written by
 * update_platform_settings()/reset_platform_settings() (Prompt 25,
 * 20260816092200_platform_settings.sql) -- the Settings page's own Change
 * History link reuses this same Audit page rather than a parallel view.
 */
export const AUDIT_ACTIONS = [
  'auth.admin_login',
  'auth.admin_logout',
  'profile.status_changed',
  'profile.role_changed',
  'dealer.verification_status_changed',
  'car.status_changed',
  'showroom.status_changed',
  'report.status_changed',
  'setting.updated',
  'setting.reset',
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export type AuditSeverity = 'LOW' | 'NORMAL' | 'HIGH';

/** Derived from the action, not stored -- there is no severity column on audit_logs. */
export const SEVERITY_BY_AUDIT_ACTION: Record<AuditAction, AuditSeverity> = {
  'auth.admin_login': 'LOW',
  'auth.admin_logout': 'LOW',
  'profile.status_changed': 'HIGH',
  'profile.role_changed': 'HIGH',
  'dealer.verification_status_changed': 'HIGH',
  'car.status_changed': 'NORMAL',
  'showroom.status_changed': 'NORMAL',
  'report.status_changed': 'NORMAL',
  'setting.updated': 'HIGH',
  'setting.reset': 'HIGH',
};
