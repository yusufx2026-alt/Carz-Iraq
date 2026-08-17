import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getCarRequestAnalytics } from '@/services/analytics.service';

export function useCarRequestAnalytics(dateFrom: Date, dateTo: Date) {
  return useQuery({
    queryKey: queryKeys.analytics.carRequests(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getCarRequestAnalytics(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
  });
}
