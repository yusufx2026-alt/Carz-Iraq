import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { useUserAnalytics } from '@/features/analytics/useUserAnalytics';

import { breakdownToChartData } from '../breakdown';
import { DonutChart } from '../donut-chart';
import { LineChart } from '../line-chart';
import { MiniStat } from '../mini-stat';
import { ChartCard, SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

export function UserSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const query = useUserAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.users')}>
      <QueryBoundary query={query} loadingMessage={t('common.loading')}>
        {(users) => (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <MiniStat label={t('analytics.users.activeUsers')} value={users.active_users} />
              <MiniStat label={t('analytics.users.suspendedUsers')} value={users.suspended_users} />
              <MiniStat label={t('analytics.users.newCustomers')} value={users.new_customers} />
              <MiniStat label={t('analytics.users.newDealers')} value={users.new_dealers} />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ChartCard title={t('analytics.users.byRole')}>
                <DonutChart
                  data={breakdownToChartData(users.by_role, t, 'roles')}
                  ariaLabel={t('analytics.users.byRole')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.users.newUsersByDay')}>
                <LineChart
                  data={users.new_users_by_day.map((d) => ({ day: d.day, count: d.count }))}
                  ariaLabel={t('analytics.users.newUsersByDay')}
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
