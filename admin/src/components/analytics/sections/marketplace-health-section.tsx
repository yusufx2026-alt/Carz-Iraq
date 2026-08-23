import { useTranslation } from 'react-i18next';

import { useCarRequestAnalytics } from '@/features/analytics/useCarRequestAnalytics';
import { useReportAnalytics } from '@/features/analytics/useReportAnalytics';
import { useVehicleAnalytics } from '@/features/analytics/useVehicleAnalytics';

import { RateStat } from '../rate-stat';
import { SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

export function MarketplaceHealthSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const vehicles = useVehicleAnalytics(dateFrom, dateTo);
  const reports = useReportAnalytics(dateFrom, dateTo);
  const carRequests = useCarRequestAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.marketplaceHealth')}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <RateStat
          label={t('analytics.vehicles.moderationRate')}
          pct={vehicles.data?.moderation_rate?.approval_rate_pct ?? null}
          noDataLabel={t('analytics.charts.noData')}
        />
        <RateStat
          label={t('analytics.reports.resolutionRate')}
          pct={reports.data?.resolution_rate?.resolution_rate_pct ?? null}
          noDataLabel={t('analytics.charts.noData')}
        />
        <RateStat
          label={t('analytics.carRequests.responseRate')}
          pct={carRequests.data?.responses.response_rate?.response_rate_pct ?? null}
          noDataLabel={t('analytics.charts.noData')}
        />
      </div>
    </SectionShell>
  );
}
