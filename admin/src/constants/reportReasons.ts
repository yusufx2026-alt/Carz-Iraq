import type { ReportReasonEnum, ReportTargetTypeEnum } from '@/types/database.types';

/**
 * `report_reason` is one flat enum at the database level (Postgres enums
 * can't be partitioned per target type) -- this is the "centralized reason
 * configuration" Prompt 20 §5 asks for instead: the single place that says
 * which reasons make sense for which target type, so the reason dropdown in
 * ReportsPage/ReportDetailsPage/a future mobile submission flow never
 * hardcodes this mapping inline.
 */
export const REASONS_BY_TARGET_TYPE: Record<ReportTargetTypeEnum, ReportReasonEnum[]> = {
  VEHICLE: [
    'INCORRECT_INFORMATION',
    'FAKE_LISTING',
    'WRONG_PRICE',
    'ALREADY_SOLD',
    'DUPLICATE',
    'INAPPROPRIATE_CONTENT',
    'SUSPICIOUS_ACTIVITY',
    'OTHER',
  ],
  DEALER: [
    'FRAUD',
    'MISLEADING',
    'HARASSMENT',
    'UNAUTHORIZED_ACTIVITY',
    'FAKE_BUSINESS',
    'POOR_CONDUCT',
    'OTHER',
  ],
  SHOWROOM: [
    'FRAUD',
    'MISLEADING',
    'HARASSMENT',
    'UNAUTHORIZED_ACTIVITY',
    'FAKE_BUSINESS',
    'POOR_CONDUCT',
    'OTHER',
  ],
  MESSAGE: ['SPAM', 'HARASSMENT', 'SCAM', 'INAPPROPRIATE_CONTENT', 'OTHER'],
  USER: ['HARASSMENT', 'SCAM', 'SPAM', 'SUSPICIOUS_ACTIVITY', 'OTHER'],
  APPOINTMENT: ['SPAM', 'HARASSMENT', 'OTHER'],
  REVIEW: ['SPAM', 'MISLEADING', 'INAPPROPRIATE_CONTENT', 'OTHER'],
  OTHER: ['OTHER'],
};

/**
 * Reasons the database defaults to HIGH priority on creation
 * (default_report_priority() in 20260816091700_reports_moderation.sql).
 * Mirrored here only for UI hints (e.g. a "usually high priority" cue on the
 * reason picker) -- the database is the real source of truth and a client
 * can never self-declare priority.
 */
export const HIGH_PRIORITY_REASONS: ReadonlySet<ReportReasonEnum> = new Set([
  'FRAUD',
  'FAKE_LISTING',
  'SCAM',
  'HARASSMENT',
  'UNAUTHORIZED_ACTIVITY',
  'SUSPICIOUS_ACTIVITY',
]);
