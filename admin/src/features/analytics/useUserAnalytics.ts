import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getUserAnalytics } from '@/services/analytics.service';

export function useUserAnalytics(dateFrom: Date, dateTo: Date) {
  return useQuery({
    queryKey: queryKeys.analytics.users(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getUserAnalytics(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
  });
}
