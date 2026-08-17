import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getActivityAnalytics } from '@/services/analytics.service';

export function useActivityAnalytics(dateFrom: Date, dateTo: Date) {
  return useQuery({
    queryKey: queryKeys.analytics.activity(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getActivityAnalytics(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
  });
}
