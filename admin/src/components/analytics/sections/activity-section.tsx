import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';

import { QueryBoundary } from '@/components/common/query-boundary';
import { Button } from '@/components/ui/button';
import { useActivityAnalytics } from '@/features/analytics/useActivityAnalytics';

import { MiniStat } from '../mini-stat';
import { SectionShell } from '../section-shell';
import type { AnalyticsSectionProps } from './kpi-section';

/**
 * Prompt 24 §26: reuses the existing Activity feed (built in Prompt 22)
 * rather than a second history table -- this section shows admin-actor-
 * filtered counts for the selected range plus a link into that feed, not a
 * duplicate list.
 */
export function ActivitySection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const query = useActivityAnalytics(dateFrom, dateTo);

  return (
    <SectionShell title={t('analytics.sections.activity')}>
      <QueryBoundary query={query} loadingMessage={t('common.loading')}>
        {(activity) => (
          <div className="flex flex-col gap-3">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              <MiniStat
                label={t('analytics.activity.totalActions')}
                value={activity.total_admin_actions}
              />
              <MiniStat
                label={t('analytics.activity.vehicleApprovals')}
                value={activity.vehicle_approvals}
              />
              <MiniStat
                label={t('analytics.activity.vehicleRejections')}
                value={activity.vehicle_rejections}
              />
              <MiniStat
                label={t('analytics.activity.dealerApprovals')}
                value={activity.dealer_approvals}
              />
              <MiniStat
                label={t('analytics.activity.dealerSuspensions')}
                value={activity.dealer_suspensions}
              />
              <MiniStat
                label={t('analytics.activity.reportResolutions')}
                value={activity.report_resolutions}
              />
            </div>
            <div>
              <Link to="/activity">
                <Button variant="outline" size="sm">
                  {t('dashboard.viewAllActivity')}
                </Button>
              </Link>
            </div>
          </div>
        )}
      </QueryBoundary>
    </SectionShell>
  );
}
