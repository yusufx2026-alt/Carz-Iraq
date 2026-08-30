import { RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { ActivitySection } from '@/components/analytics/sections/activity-section';
import { AppointmentSection } from '@/components/analytics/sections/appointment-section';
import { CarRequestSection } from '@/components/analytics/sections/car-request-section';
import { DealerSection } from '@/components/analytics/sections/dealer-section';
import { KpiSection } from '@/components/analytics/sections/kpi-section';
import { MarketplaceHealthSection } from '@/components/analytics/sections/marketplace-health-section';
import { ReportSection } from '@/components/analytics/sections/report-section';
import { RequiresAttentionSection } from '@/components/analytics/sections/requires-attention-section';
import { RevenueSection } from '@/components/analytics/sections/revenue-section';
import { ShowroomSection } from '@/components/analytics/sections/showroom-section';
import { UserSection } from '@/components/analytics/sections/user-section';
import { VehicleSection } from '@/components/analytics/sections/vehicle-section';
import { DateRangePicker } from '@/components/analytics/date-range-picker';
import {
  computeDateRange,
  DEFAULT_DATE_RANGE_PRESET,
  type DateRange,
} from '@/components/analytics/date-range';
import { SectionShell } from '@/components/analytics/section-shell';
import { Button } from '@/components/ui/button';
import { useAnalyticsRealtime } from '@/features/analytics/useAnalyticsRealtime';
import { useAuth } from '@/features/auth/useAuth';
import { useRefreshAnalytics } from '@/features/analytics/useRefreshAnalytics';

export function AnalyticsPage() {
  const { t, i18n } = useTranslation();
  const { isSuperAdmin } = useAuth();
  const [range, setRange] = useState<DateRange>(() => computeDateRange(DEFAULT_DATE_RANGE_PRESET));
  const { refresh, lastRefreshedAt } = useRefreshAnalytics();

  useAnalyticsRealtime(range.from, range.to);

  const sectionProps = { dateFrom: range.from, dateTo: range.to };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-foreground">{t('analytics.title')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('analytics.lastUpdated', {
              time: lastRefreshedAt.toLocaleTimeString(i18n.language, {
                hour: '2-digit',
                minute: '2-digit',
              }),
            })}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void refresh()}>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {t('analytics.refresh')}
        </Button>
      </div>

      <DateRangePicker onChange={setRange} />

      <KpiSection {...sectionProps} />
      <SectionShell title={t('analytics.sections.requiresAttention')}>
        <RequiresAttentionSection {...sectionProps} />
      </SectionShell>
      <MarketplaceHealthSection {...sectionProps} />
      {isSuperAdmin && <RevenueSection {...sectionProps} />}
      <UserSection {...sectionProps} />
      <DealerSection {...sectionProps} />
      <ShowroomSection {...sectionProps} />
      <VehicleSection {...sectionProps} />
      <AppointmentSection {...sectionProps} />
      <CarRequestSection {...sectionProps} />
      <ReportSection {...sectionProps} />
      <ActivitySection {...sectionProps} />
    </div>
  );
}
