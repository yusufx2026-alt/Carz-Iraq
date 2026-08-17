import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { useAppointmentAnalytics } from '@/features/analytics/useAppointmentAnalytics';

import { BarChart } from '../bar-chart';
import { breakdownToChartData } from '../breakdown';
import { DonutChart } from '../donut-chart';
import { LineChart } from '../line-chart';
import { MiniStat } from '../mini-stat';
import { RateStat } from '../rate-stat';
import { ChartCard, SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

export function AppointmentSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const query = useAppointmentAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.appointments')}>
      <QueryBoundary query={query} loadingMessage={t('common.loading')}>
        {(appointments) => (
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              <RateStat
                label={t('analytics.appointments.completed')}
                pct={appointments.completion_rates?.completion_rate_pct ?? null}
                noDataLabel={t('analytics.charts.noData')}
              />
              <RateStat
                label={t('analytics.appointments.cancelled')}
                pct={appointments.completion_rates?.cancellation_rate_pct ?? null}
                noDataLabel={t('analytics.charts.noData')}
              />
              <RateStat
                label={t('analytics.appointments.noShow')}
                pct={appointments.completion_rates?.no_show_rate_pct ?? null}
                noDataLabel={t('analytics.charts.noData')}
              />
              <MiniStat
                label={t('analytics.appointments.upcoming')}
                value={appointments.upcoming_appointments}
              />
              <MiniStat
                label={t('analytics.appointments.schedulingConflicts')}
                value={appointments.scheduling_conflicts}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <ChartCard title={t('analytics.appointments.byStatus')}>
                <DonutChart
                  data={breakdownToChartData(appointments.by_status, t, 'appointmentStatuses')}
                  ariaLabel={t('analytics.appointments.byStatus')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.appointments.byType')}>
                <BarChart
                  data={breakdownToChartData(appointments.by_type, t, 'appointmentTypes')}
                  ariaLabel={t('analytics.appointments.byType')}
                  emptyMessage={t('analytics.charts.noData')}
                />
              </ChartCard>
              <ChartCard title={t('analytics.appointments.appointmentsByDay')}>
                <LineChart
                  data={appointments.appointments_by_day.map((d) => ({
                    day: d.day,
                    count: d.count,
                  }))}
                  ariaLabel={t('analytics.appointments.appointmentsByDay')}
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
