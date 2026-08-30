import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import type { LanguageCode } from '@/constants/languages';
import { useRevenueAnalytics } from '@/features/analytics/useRevenueAnalytics';
import type { RevenueByPlan } from '@/types/analytics';
import { formatCurrency } from '@/utils/currency';

import { breakdownToChartData } from '../breakdown';
import { ChartEmptyState } from '../chart-empty-state';
import { DonutChart } from '../donut-chart';
import { LineChart } from '../line-chart';
import { MiniStat } from '../mini-stat';
import { RankingTable } from '../ranking-table';
import { ChartCard, SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

function planRankingRows(plans: RevenueByPlan[], currency: 'usd' | 'iqd') {
  return plans
    .filter((plan) => plan[currency] > 0)
    .sort((a, b) => b[currency] - a[currency])
    .map((plan) => ({ label: plan.plan_name, value: plan[currency] }));
}

export function RevenueSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as LanguageCode;
  const query = useRevenueAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.revenue')}>
      <QueryBoundary query={query} loadingMessage={t('common.loading')}>
        {(revenue) => {
          const currencies = Object.keys(revenue.total_revenue);
          return (
            <div className="flex flex-col gap-4">
              {currencies.length === 0 ? (
                <ChartEmptyState message={t('analytics.revenue.noRevenue')} />
              ) : (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {currencies.map((currency) => (
                    <MiniStat
                      key={currency}
                      label={t('analytics.revenue.totalRevenue', { currency })}
                      value={revenue.total_revenue[currency] ?? 0}
                      formatValue={(value) =>
                        formatCurrency(value, currency as 'USD' | 'IQD', locale)
                      }
                    />
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <ChartCard title={t('analytics.revenue.trendUsd')}>
                  <LineChart
                    data={revenue.revenue_by_day.map((d) => ({ day: d.day, count: d.usd }))}
                    ariaLabel={t('analytics.revenue.trendUsd')}
                    emptyMessage={t('analytics.charts.noData')}
                  />
                </ChartCard>
                <ChartCard title={t('analytics.revenue.trendIqd')}>
                  <LineChart
                    data={revenue.revenue_by_day.map((d) => ({ day: d.day, count: d.iqd }))}
                    ariaLabel={t('analytics.revenue.trendIqd')}
                    emptyMessage={t('analytics.charts.noData')}
                  />
                </ChartCard>
                <ChartCard title={t('analytics.revenue.byPlanUsd')}>
                  <RankingTable
                    rows={planRankingRows(revenue.revenue_by_plan, 'usd')}
                    emptyMessage={t('analytics.charts.noData')}
                    formatValue={(value) => formatCurrency(value, 'USD', locale)}
                  />
                </ChartCard>
                <ChartCard title={t('analytics.revenue.byPlanIqd')}>
                  <RankingTable
                    rows={planRankingRows(revenue.revenue_by_plan, 'iqd')}
                    emptyMessage={t('analytics.charts.noData')}
                    formatValue={(value) => formatCurrency(value, 'IQD', locale)}
                  />
                </ChartCard>
                <ChartCard title={t('analytics.revenue.paymentCounts')}>
                  <DonutChart
                    data={breakdownToChartData(revenue.payment_counts, t, 'paymentStatuses')}
                    ariaLabel={t('analytics.revenue.paymentCounts')}
                    emptyMessage={t('analytics.charts.noData')}
                  />
                </ChartCard>
              </div>
            </div>
          );
        }}
      </QueryBoundary>
    </SectionShell>
  );
}
