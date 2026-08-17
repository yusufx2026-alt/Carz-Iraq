import { useTranslation } from 'react-i18next';

import { useAppointmentAnalytics } from '@/features/analytics/useAppointmentAnalytics';
import { useCarRequestAnalytics } from '@/features/analytics/useCarRequestAnalytics';
import { useReportAnalytics } from '@/features/analytics/useReportAnalytics';
import { useVehicleAnalytics } from '@/features/analytics/useVehicleAnalytics';

import { RateStat } from '../rate-stat';
import { SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

/**
 * A quick-glance rollup of the four rate metrics computed elsewhere on the
 * page (Prompt 24 §31) -- reuses the same query keys the domain sections
 * above already fetch, so this adds no extra network round trip.
 */
export function MarketplaceHealthSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const vehicles = useVehicleAnalytics(dateFrom, dateTo);
  const reports = useReportAnalytics(dateFrom, dateTo);
  const appointments = useAppointmentAnalytics(dateFrom, dateTo);
  const carRequests = useCarRequestAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.marketplaceHealth')}>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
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
          label={t('analytics.appointments.completed')}
          pct={appointments.data?.completion_rates?.completion_rate_pct ?? null}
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
