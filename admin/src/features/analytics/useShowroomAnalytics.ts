import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getShowroomAnalytics } from '@/services/analytics.service';

export function useShowroomAnalytics(dateFrom: Date, dateTo: Date) {
  return useQuery({
    queryKey: queryKeys.analytics.showrooms(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getShowroomAnalytics(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
  });
}
