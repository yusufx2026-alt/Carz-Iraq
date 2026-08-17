import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { queryKeys } from '@/lib/queryKeys';
import { subscribeToOperationalCounts } from '@/services/analytics.service';

/**
 * Mounted from AnalyticsPage only (not app-wide like notifications) --
 * refreshes just the KPI summary for the currently selected range while the
 * page is open. See subscribeToOperationalCounts() for why this stays
 * scoped to that one small query instead of the chart-heavy domain queries.
 */
export function useAnalyticsRealtime(dateFrom: Date, dateTo: Date) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = subscribeToOperationalCounts(() => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.analytics.kpiSummary(dateFrom.toISOString(), dateTo.toISOString()),
      });
    });

    return unsubscribe;
  }, [dateFrom, dateTo, queryClient]);
}
