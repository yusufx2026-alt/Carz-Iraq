import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { useCarRequestAnalytics } from '@/features/analytics/useCarRequestAnalytics';

import { breakdownToChartData } from '../breakdown';
import { DonutChart } from '../donut-chart';
import { LineChart } from '../line-chart';
import { MiniStat } from '../mini-stat';
import { RateStat } from '../rate-stat';
import { ChartCard, SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

export function CarRequestSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const query = useCarRequestAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.carRequests')}>
      <QueryBoundary query={query} loadingMessage={t('common.loading')}>
        {(carRequests) => (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              <MiniStat
                label={t('analytics.carRequests.matched')}
                value={carRequests.matching.matched_requests}
              />
              <MiniStat
                label={t('analytics.carRequests.unmatched')}
                value={carRequests.matching.unmatched_requests}
              />
              <MiniStat
                label={t('analytics.carRequests.unanswered')}
                value={carRequests.unanswered_requests}
              />
              <MiniStat
                label={t('analytics.carRequests.responses')}
                value={carRequests.responses.total_responses}
              />
              <RateStat
                label={t('analytics.carRequests.responseRate')}
                pct={carRequests.responses.response_rate?.response_rate_pct ?? null}
                noDataLabel={t('analytics.charts.noData')}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <ChartCard title={t('analytics.carRequests.byStatus')}>
                <DonutChart
                  data={breakdownToChartData(carRequests.by_status, t, 'carRequestStatuses')}
                  ariaLabel={t('analytics.carRequests.byStatus')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.carRequests.requestsByDay')}>
                <LineChart
                  data={carRequests.requests_by_day.map((d) => ({ day: d.day, count: d.count }))}
                  ariaLabel={t('analytics.carRequests.requestsByDay')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.carRequests.responsesByDay')}>
                <LineChart
                  data={carRequests.responses.responses_by_day.map((d) => ({
                    day: d.day,
                    count: d.count,
                  }))}
                  ariaLabel={t('analytics.carRequests.responsesByDay')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
            </div>
          </div>
        )}
      </QueryBoundary>
    </SectionShell>
  );
}
