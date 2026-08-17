import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getReportAnalytics } from '@/services/analytics.service';

export function useReportAnalytics(dateFrom: Date, dateTo: Date) {
  return useQuery({
    queryKey: queryKeys.analytics.reports(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getReportAnalytics(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
  });
}
