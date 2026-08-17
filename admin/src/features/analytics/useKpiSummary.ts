import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getKpiSummary } from '@/services/analytics.service';

export function useKpiSummary(dateFrom: Date, dateTo: Date) {
  return useQuery({
    queryKey: queryKeys.analytics.kpiSummary(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getKpiSummary(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
  });
}
