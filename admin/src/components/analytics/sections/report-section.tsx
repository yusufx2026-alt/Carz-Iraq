import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { useReportAnalytics } from '@/features/analytics/useReportAnalytics';

import { BarChart } from '../bar-chart';
import { breakdownToChartData } from '../breakdown';
import { DonutChart } from '../donut-chart';
import { LineChart } from '../line-chart';
import { MiniStat } from '../mini-stat';
import { RateStat } from '../rate-stat';
import { ChartCard, SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

export function ReportSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const query = useReportAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.reports')}>
      <QueryBoundary query={query} loadingMessage={t('common.loading')}>
        {(reports) => (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <RateStat
                label={t('analytics.reports.resolutionRate')}
                pct={reports.resolution_rate?.resolution_rate_pct ?? null}
                noDataLabel={t('analytics.charts.noData')}
              />
              <MiniStat
                label={t('analytics.reports.openHighPriority')}
                value={reports.open_high_priority}
              />
              <MiniStat label={t('analytics.reports.openCritical')} value={reports.open_critical} />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <ChartCard title={t('analytics.reports.byStatus')}>
                <DonutChart
                  data={breakdownToChartData(reports.by_status, t, 'reportStatuses')}
                  ariaLabel={t('analytics.reports.byStatus')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.reports.byReason')}>
                <BarChart
                  data={breakdownToChartData(reports.by_reason, t, 'reportReasons')}
                  ariaLabel={t('analytics.reports.byReason')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.reports.reportsByDay')}>
                <LineChart
                  data={reports.reports_by_day.map((d) => ({ day: d.day, count: d.count }))}
                  ariaLabel={t('analytics.reports.reportsByDay')}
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
