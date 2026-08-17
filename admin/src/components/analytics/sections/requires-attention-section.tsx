import { AlertTriangle, Clock, HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { StatCard } from '@/components/ui/stat-card';
import { useAppointmentAnalytics } from '@/features/analytics/useAppointmentAnalytics';
import { useCarRequestAnalytics } from '@/features/analytics/useCarRequestAnalytics';
import { useReportAnalytics } from '@/features/analytics/useReportAnalytics';
import { useVehicleAnalytics } from '@/features/analytics/useVehicleAnalytics';

import type { AnalyticsSectionProps } from './kpi-section';

/**
 * Every figure here is a current-state (stock) count, not scoped to the
 * selected date range -- "3 listings pending review" means right now,
 * regardless of what range the rest of the page is showing. Reuses the
 * same four domain queries the sections below already fetch (same query
 * key, same cache entry -- no extra network round trip).
 */
export function RequiresAttentionSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const vehicleQuery = useVehicleAnalytics(dateFrom, dateTo);
  const reportQuery = useReportAnalytics(dateFrom, dateTo);
  const appointmentQuery = useAppointmentAnalytics(dateFrom, dateTo);
  const carRequestQuery = useCarRequestAnalytics(dateFrom, dateTo);

  if (
    vehicleQuery.isPending ||
    reportQuery.isPending ||
    appointmentQuery.isPending ||
    carRequestQuery.isPending
  ) {
    return null;
  }
  if (
    vehicleQuery.isError ||
    reportQuery.isError ||
    appointmentQuery.isError ||
    carRequestQuery.isError
  ) {
    return null;
  }

  return (
    <QueryBoundary query={vehicleQuery} loadingMessage={t('common.loading')}>
      {(vehicles) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Clock}
            label={t('dashboard.pendingReviews')}
            value={vehicles.by_status.PENDING_REVIEW}
            to="/vehicles?status=PENDING_REVIEW"
          />
          <StatCard
            icon={AlertTriangle}
            label={t('dashboard.highPriorityReports')}
            value={
              (reportQuery.data?.open_high_priority ?? 0) + (reportQuery.data?.open_critical ?? 0)
            }
            to="/reports?priority=HIGH"
          />
          <StatCard
            icon={AlertTriangle}
            label={t('dashboard.appointmentConflicts')}
            value={appointmentQuery.data?.scheduling_conflicts ?? 0}
            to="/appointments?conflicts=1"
          />
          <StatCard
            icon={HelpCircle}
            label={t('analytics.carRequests.unanswered')}
            value={carRequestQuery.data?.unanswered_requests ?? 0}
          />
        </div>
      )}
    </QueryBoundary>
  );
}
