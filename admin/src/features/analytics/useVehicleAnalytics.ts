import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getVehicleAnalytics } from '@/services/analytics.service';

export function useVehicleAnalytics(dateFrom: Date, dateTo: Date) {
  return useQuery({
    queryKey: queryKeys.analytics.vehicles(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getVehicleAnalytics(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
  });
}
