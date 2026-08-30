import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getRevenueAnalytics } from '@/services/analytics.service';

export function useRevenueAnalytics(dateFrom: Date, dateTo: Date, options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: queryKeys.analytics.revenue(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getRevenueAnalytics(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
    enabled: options?.enabled ?? true,
  });
}
