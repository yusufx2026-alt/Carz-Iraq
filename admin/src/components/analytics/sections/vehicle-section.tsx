import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { useVehicleAnalytics } from '@/features/analytics/useVehicleAnalytics';
import type { AnalyticsPriceBucket } from '@/types/analytics';
import type { LanguageCode } from '@/constants/languages';
import { formatCurrency } from '@/utils/currency';

import { BarChart } from '../bar-chart';
import { breakdownToChartData } from '../breakdown';
import { DonutChart } from '../donut-chart';
import { LineChart } from '../line-chart';
import { MiniStat } from '../mini-stat';
import { RankingTable } from '../ranking-table';
import { RateStat } from '../rate-stat';
import { ChartCard, SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

function priceBucketsToChartData(
  buckets: AnalyticsPriceBucket[],
  currency: 'USD' | 'IQD',
  locale: LanguageCode,
  andAboveLabel: (value: string) => string,
) {
  return buckets.map((bucket, index) => {
    const previousBound = index === 0 ? 0 : (buckets[index - 1]?.upper_bound ?? 0);
    if (bucket.upper_bound === null) {
      return {
        label: andAboveLabel(formatCurrency(previousBound, currency, locale)),
        value: bucket.count,
      };
    }
    const upper = formatCurrency(bucket.upper_bound, currency, locale);
    return {
      label:
        index === 0
          ? `< ${upper}`
          : `${formatCurrency(previousBound, currency, locale)} – ${upper}`,
      value: bucket.count,
    };
  });
}

export function VehicleSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language as LanguageCode;
  const query = useVehicleAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.vehicles')}>
      <QueryBoundary query={query} loadingMessage={t('common.loading')}>
        {(vehicles) => (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <MiniStat
                label={t('analytics.vehicles.approved')}
                value={vehicles.moderation_rate?.approved ?? 0}
              />
              <MiniStat
                label={t('analytics.vehicles.rejected')}
                value={vehicles.moderation_rate?.rejected ?? 0}
              />
              <RateStat
                label={t('analytics.vehicles.moderationRate')}
                pct={vehicles.moderation_rate?.approval_rate_pct ?? null}
                noDataLabel={t('analytics.charts.noData')}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ChartCard title={t('analytics.vehicles.byStatus')}>
                <DonutChart
                  data={breakdownToChartData(vehicles.by_status, t, 'listingStatuses')}
                  ariaLabel={t('analytics.vehicles.byStatus')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.vehicles.submissionsByDay')}>
                <LineChart
                  data={vehicles.submissions_by_day.map((d) => ({ day: d.day, count: d.count }))}
                  ariaLabel={t('analytics.vehicles.submissionsByDay')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.vehicles.approvalsByDay')}>
                <LineChart
                  data={vehicles.approvals_by_day.map((d) => ({ day: d.day, count: d.count }))}
                  ariaLabel={t('analytics.vehicles.approvalsByDay')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.vehicles.rejectionsByDay')}>
                <LineChart
                  data={vehicles.rejections_by_day.map((d) => ({ day: d.day, count: d.count }))}
                  ariaLabel={t('analytics.vehicles.rejectionsByDay')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.vehicles.topBrands')}>
                <RankingTable
                  rows={vehicles.top_brands_by_active_listings.map((b) => ({
                    label: b.name,
                    value: b.active_listing_count,
                  }))}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.vehicles.topModels')}>
                <RankingTable
                  rows={vehicles.top_models_by_active_listings.map((m) => ({
                    label: m.name,
                    sublabel: m.brand_name,
                    value: m.active_listing_count,
                  }))}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.vehicles.priceDistributionUsd')}>
                <BarChart
                  data={priceBucketsToChartData(
                    vehicles.price_distribution_usd,
                    'USD',
                    locale,
                    (v) => t('analytics.vehicles.andAbove', { value: v }),
                  )}
                  ariaLabel={t('analytics.vehicles.priceDistributionUsd')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.vehicles.priceDistributionIqd')}>
                <BarChart
                  data={priceBucketsToChartData(
                    vehicles.price_distribution_iqd,
                    'IQD',
                    locale,
                    (v) => t('analytics.vehicles.andAbove', { value: v }),
                  )}
                  ariaLabel={t('analytics.vehicles.priceDistributionIqd')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.vehicles.byGovernorate')}>
                <BarChart
                  data={breakdownToChartData(vehicles.cars_by_governorate, t, 'governorates')}
                  ariaLabel={t('analytics.vehicles.byGovernorate')}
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
