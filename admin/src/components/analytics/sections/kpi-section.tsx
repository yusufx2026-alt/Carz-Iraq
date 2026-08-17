import {
  Building2,
  Calendar,
  Car,
  ClipboardList,
  Flag,
  MessageSquare,
  Store,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { QueryBoundary } from '@/components/common/query-boundary';
import { StatCard } from '@/components/ui/stat-card';
import { useKpiSummary } from '@/features/analytics/useKpiSummary';

import { TrendIndicator } from '../trend-indicator';

export interface AnalyticsSectionProps {
  dateFrom: Date;
  dateTo: Date;
}

/**
 * The page's top KPI row (Prompt 24 §2/§4). Verified Showrooms, Car
 * Requests, and Dealer Responses carry no `to` -- this app has no flat
 * showrooms list or dedicated car-request admin page to deep-link to
 * (showrooms live inside each dealer's detail page; car requests were
 * explicitly out of scope for an Admin management page, see docs/
 * ARCHITECTURE.md §17), and a fabricated link would be worse than none.
 */
export function KpiSection({ dateFrom, dateTo }: AnalyticsSectionProps) {
  const { t } = useTranslation();
  const query = useKpiSummary(dateFrom, dateTo);

  return (
    <QueryBoundary query={query} loadingMessage={t('common.loading')}>
      {(kpi) => (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            icon={Users}
            label={t('analytics.kpi.totalUsers')}
            value={kpi.total_users.value}
            to="/users"
            trend={
              <TrendIndicator
                value={kpi.total_users.value}
                previousValue={kpi.total_users.previous_value}
              />
            }
          />
          <StatCard
            icon={Building2}
            label={t('analytics.kpi.totalDealers')}
            value={kpi.total_dealers.value}
            to="/dealers"
            trend={
              <TrendIndicator
                value={kpi.total_dealers.value}
                previousValue={kpi.total_dealers.previous_value}
              />
            }
          />
          <StatCard
            icon={Store}
            label={t('analytics.kpi.verifiedShowrooms')}
            value={kpi.verified_showrooms.value}
          />
          <StatCard
            icon={Car}
            label={t('analytics.kpi.activeVehicles')}
            value={kpi.active_vehicles.value}
            to="/vehicles?status=PUBLISHED"
          />
          <StatCard
            icon={Calendar}
            label={t('analytics.kpi.appointments')}
            value={kpi.appointments.value}
            to="/appointments"
            trend={
              <TrendIndicator
                value={kpi.appointments.value}
                previousValue={kpi.appointments.previous_value}
              />
            }
          />
          <StatCard
            icon={ClipboardList}
            label={t('analytics.kpi.carRequests')}
            value={kpi.car_requests.value}
            trend={
              <TrendIndicator
                value={kpi.car_requests.value}
                previousValue={kpi.car_requests.previous_value}
              />
            }
          />
          <StatCard
            icon={MessageSquare}
            label={t('analytics.kpi.dealerResponses')}
            value={kpi.dealer_responses.value}
            trend={
              <TrendIndicator
                value={kpi.dealer_responses.value}
                previousValue={kpi.dealer_responses.previous_value}
              />
            }
          />
          <StatCard
            icon={Flag}
            label={t('analytics.kpi.openReports')}
            value={kpi.open_reports.value}
            to="/reports?status=OPEN"
          />
        </div>
      )}
    </QueryBoundary>
  );
}
