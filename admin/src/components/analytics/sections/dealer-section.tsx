import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { useDealerAnalytics } from '@/features/analytics/useDealerAnalytics';

import { breakdownToChartData } from '../breakdown';
import { DonutChart } from '../donut-chart';
import { LineChart } from '../line-chart';
import { RankingTable } from '../ranking-table';
import { ChartCard, SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

export function DealerSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const query = useDealerAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.dealers')}>
      <QueryBoundary query={query} loadingMessage={t('common.loading')}>
        {(dealers) => (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <ChartCard title={t('analytics.dealers.byVerificationStatus')}>
              <DonutChart
                data={breakdownToChartData(
                  dealers.by_verification_status,
                  t,
                  'dealerVerificationStatuses',
                )}
                ariaLabel={t('analytics.dealers.byVerificationStatus')}
                emptyMessage={t('analytics.charts.noData')}
              />
            </ChartCard>
            <ChartCard title={t('analytics.dealers.newDealersByDay')}>
              <LineChart
                data={dealers.new_dealers_by_day.map((d) => ({ day: d.day, count: d.count }))}
                ariaLabel={t('analytics.dealers.newDealersByDay')}
                emptyMessage={t('analytics.charts.noData')}
              />
            </ChartCard>
            <ChartCard title={t('analytics.dealers.topDealers')}>
              <RankingTable
                rows={dealers.top_dealers_by_active_vehicles.map((d) => ({
                  label: d.business_name,
                  value: d.active_vehicle_count,
                }))}
                emptyMessage={t('analytics.charts.noData')}
              />
            </ChartCard>
          </div>
        )}
      </QueryBoundary>
    </SectionShell>
  );
}
