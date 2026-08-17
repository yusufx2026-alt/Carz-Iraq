import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getDealerAnalytics } from '@/services/analytics.service';

export function useDealerAnalytics(dateFrom: Date, dateTo: Date) {
  return useQuery({
    queryKey: queryKeys.analytics.dealers(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getDealerAnalytics(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
  });
}
