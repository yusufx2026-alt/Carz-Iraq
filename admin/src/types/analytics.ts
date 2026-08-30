import type {
  AppointmentStatusEnum,
  AppointmentTypeEnum,
  CarRequestStatusEnum,
  DealerVerificationStatusEnum,
  ListingStatusEnum,
  PaymentStatusEnum,
  ReportStatusEnum,
  ShowroomStatusEnum,
  UserRoleEnum,
} from './database.types';

// Hand-written to match the exact jsonb shape each analytics_*_stats() RPC in
// 20260816092100_admin_analytics.sql builds -- these are not generated from
// the database schema (the RPCs return `jsonb`, not a typed table row), so
// keep this file in sync by hand whenever that migration's output shape
// changes. Verified against the migration's local smoke test
// (smoke_test_admin_analytics.sql) before this file was written.

/** One point in a day-bucketed trend series. `day` is an ISO date-time string (midnight, Asia/Baghdad). */
export interface AnalyticsDayCount {
  day: string;
  count: number;
}

/** A single price bucket. `upper_bound: null` on the last bucket means "and above." */
export interface AnalyticsPriceBucket {
  upper_bound: number | null;
  count: number;
}

/** A KPI card value with a period-over-period comparison. */
export interface AnalyticsKpiValue {
  value: number;
  previous_value: number;
}

/** A KPI card value with no accurate historical comparison available (see analytics_kpi_summary's own comment). */
export interface AnalyticsKpiValueOnly {
  value: number;
}

export interface UserAnalytics {
  total_users: number;
  by_role: Record<UserRoleEnum, number>;
  active_users: number;
  suspended_users: number;
  new_customers: number;
  new_dealers: number;
  new_users_by_day: AnalyticsDayCount[];
}

export interface DealerRanking {
  dealer_id: string;
  business_name: string;
  active_vehicle_count: number;
}

export interface DealerAnalytics {
  total_dealers: number;
  by_verification_status: Record<DealerVerificationStatusEnum, number>;
  new_dealers_by_day: AnalyticsDayCount[];
  top_dealers_by_active_vehicles: DealerRanking[];
}

export interface ShowroomRanking {
  showroom_id: string;
  name: string;
  active_listing_count: number;
}

export interface ShowroomAnalytics {
  total_showrooms: number;
  by_status: Record<ShowroomStatusEnum, number>;
  new_showrooms_by_day: AnalyticsDayCount[];
  /** Only governorates with at least one active branch of an APPROVED showroom appear -- not zero-filled. */
  showrooms_by_governorate: Record<string, number>;
  top_showrooms_by_active_listings: ShowroomRanking[];
}

export interface BrandRanking {
  brand_id: string;
  name: string;
  active_listing_count: number;
}

export interface ModelRanking {
  model_id: string;
  name: string;
  brand_name: string;
  active_listing_count: number;
}

export interface ModerationRate {
  approved: number;
  rejected: number;
  approval_rate_pct: number;
  rejection_rate_pct: number;
}

export interface VehicleAnalytics {
  total_listings: number;
  by_status: Record<ListingStatusEnum, number>;
  submissions_by_day: AnalyticsDayCount[];
  approvals_by_day: AnalyticsDayCount[];
  rejections_by_day: AnalyticsDayCount[];
  /** null when no approve/reject decision happened in range -- "not enough data," never a fabricated 0%. */
  moderation_rate: ModerationRate | null;
  top_brands_by_active_listings: BrandRanking[];
  top_models_by_active_listings: ModelRanking[];
  price_distribution_usd: AnalyticsPriceBucket[];
  price_distribution_iqd: AnalyticsPriceBucket[];
  /** PUBLISHED listings only, only governorates with data -- not zero-filled. */
  cars_by_governorate: Record<string, number>;
}

export interface AppointmentCompletionRates {
  total_eligible: number;
  completed: number;
  cancelled: number;
  no_show: number;
  declined: number;
  completion_rate_pct: number;
  cancellation_rate_pct: number;
  no_show_rate_pct: number;
}

export interface AppointmentAnalytics {
  total_appointments: number;
  by_status: Record<AppointmentStatusEnum, number>;
  by_type: Record<AppointmentTypeEnum, number>;
  appointments_by_day: AnalyticsDayCount[];
  /** null when no appointment reached a terminal outcome in range. */
  completion_rates: AppointmentCompletionRates | null;
  upcoming_appointments: number;
  scheduling_conflicts: number;
}

export interface CarRequestMatchingStats {
  matched_requests: number;
  unmatched_requests: number;
  avg_responses_per_matched_request: number | null;
}

export interface CarRequestResponseRate {
  eligible_requests: number;
  requests_with_response: number;
  response_rate_pct: number;
}

export interface CarRequestResponseStats {
  total_responses: number;
  responses_by_day: AnalyticsDayCount[];
  /** null when no request was matched in range. */
  response_rate: CarRequestResponseRate | null;
}

export interface CarRequestAnalytics {
  total_requests: number;
  by_status: Record<CarRequestStatusEnum, number>;
  unanswered_requests: number;
  requests_by_day: AnalyticsDayCount[];
  matching: CarRequestMatchingStats;
  responses: CarRequestResponseStats;
}

export interface ReportResolutionRate {
  resolved: number;
  rejected: number;
  resolution_rate_pct: number;
}

export interface ReportAnalytics {
  total_reports: number;
  by_status: Record<ReportStatusEnum, number>;
  open_high_priority: number;
  open_critical: number;
  /** Only reasons with at least one report in range appear -- not zero-filled. */
  by_reason: Record<string, number>;
  reports_by_day: AnalyticsDayCount[];
  /** null when no report was resolved or rejected in range. */
  resolution_rate: ReportResolutionRate | null;
}

/** Admin/Super Admin actor-filtered counts only -- see the migration header for why. */
export interface ActivityAnalytics {
  total_admin_actions: number;
  vehicle_approvals: number;
  vehicle_rejections: number;
  dealer_approvals: number;
  dealer_suspensions: number;
  report_resolutions: number;
}

export interface RevenueByDay {
  day: string;
  usd: number;
  iqd: number;
}

export interface RevenueByPlan {
  plan_id: string;
  plan_name: string;
  usd: number;
  iqd: number;
}

export interface RevenueAnalytics {
  /** Only currencies with at least one SUCCEEDED payment in range appear -- not zero-filled (there is no fixed currency list to zero-fill against). */
  total_revenue: Record<string, number>;
  revenue_by_day: RevenueByDay[];
  /** Only plans with revenue > 0 in either currency appear -- not zero-filled. */
  revenue_by_plan: RevenueByPlan[];
  payment_counts: Record<PaymentStatusEnum, number>;
}

export interface KpiSummary {
  total_users: AnalyticsKpiValue;
  total_dealers: AnalyticsKpiValue;
  /** No previous_value: this schema has no status-history table (see analytics_kpi_summary's comment). */
  verified_showrooms: AnalyticsKpiValueOnly;
  active_vehicles: AnalyticsKpiValueOnly;
  appointments: AnalyticsKpiValue;
  car_requests: AnalyticsKpiValue;
  dealer_responses: AnalyticsKpiValue;
  open_reports: AnalyticsKpiValueOnly;
}

/** A [date_from, date_to) instant pair -- always sent/received as ISO timestamptz strings. */
export interface AnalyticsDateRange {
  date_from: string;
  date_to: string;
}
