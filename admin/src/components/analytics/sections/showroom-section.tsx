import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { useShowroomAnalytics } from '@/features/analytics/useShowroomAnalytics';

import { BarChart } from '../bar-chart';
import { breakdownToChartData } from '../breakdown';
import { DonutChart } from '../donut-chart';
import { LineChart } from '../line-chart';
import { RankingTable } from '../ranking-table';
import { ChartCard, SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

export function ShowroomSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const query = useShowroomAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.showrooms')}>
      <QueryBoundary query={query} loadingMessage={t('common.loading')}>
        {(showrooms) => (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <ChartCard title={t('analytics.showrooms.byStatus')}>
              <DonutChart
                data={breakdownToChartData(showrooms.by_status, t, 'showroomStatuses')}
                ariaLabel={t('analytics.showrooms.byStatus')}
                emptyMessage={t('analytics.charts.noData')}
              />
            </ChartCard>
            <ChartCard title={t('analytics.showrooms.newShowroomsByDay')}>
              <LineChart
                data={showrooms.new_showrooms_by_day.map((d) => ({ day: d.day, count: d.count }))}
                ariaLabel={t('analytics.showrooms.newShowroomsByDay')}
                emptyMessage={t('analytics.charts.noData')}
              />
            </ChartCard>
            <ChartCard title={t('analytics.showrooms.byGovernorate')}>
              <BarChart
                data={breakdownToChartData(showrooms.showrooms_by_governorate, t, 'governorates')}
                ariaLabel={t('analytics.showrooms.byGovernorate')}
                emptyMessage={t('analytics.charts.noData')}
              />
            </ChartCard>
            <ChartCard title={t('analytics.showrooms.topShowrooms')}>
              <RankingTable
                rows={showrooms.top_showrooms_by_active_listings.map((s) => ({
                  label: s.name,
                  value: s.active_listing_count,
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
