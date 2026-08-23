import { AlertTriangle, Clock, HelpCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { StatCard } from '@/components/ui/stat-card';
import { useCarRequestAnalytics } from '@/features/analytics/useCarRequestAnalytics';
import { useReportAnalytics } from '@/features/analytics/useReportAnalytics';
import { useVehicleAnalytics } from '@/features/analytics/useVehicleAnalytics';

import type { AnalyticsSectionProps } from './kpi-section';

export function RequiresAttentionSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const vehicleQuery = useVehicleAnalytics(dateFrom, dateTo);
  const reportQuery = useReportAnalytics(dateFrom, dateTo);
  const carRequestQuery = useCarRequestAnalytics(dateFrom, dateTo);

  if (
    vehicleQuery.isPending ||
    reportQuery.isPending ||
    carRequestQuery.isPending
  ) {
    return null;
  }
  if (
    vehicleQuery.isError ||
    reportQuery.isError ||
    carRequestQuery.isError
  ) {
    return null;
  }

  return (
    <QueryBoundary query={vehicleQuery} loadingMessage={t('common.loading')}>
      {(vehicles) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
            icon={HelpCircle}
            label={t('analytics.carRequests.unanswered')}
            value={carRequestQuery.data?.unanswered_requests ?? 0}
          />
        </div>
      )}
    </QueryBoundary>
  );
}
