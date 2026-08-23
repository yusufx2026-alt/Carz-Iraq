import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import * as dealerAnalyticsService from '@/services/dealerAnalytics.service';

export function useVehicleAnalytics(showroomIds: string[]) {
  return useQuery({
    queryKey: queryKeys.dealerAnalytics.vehicles(showroomIds),
    queryFn: () => dealerAnalyticsService.getVehicleAnalytics(showroomIds),
  });
}


export function useCarRequestAnalytics(showroomIds: string[]) {
  return useQuery({
    queryKey: queryKeys.dealerAnalytics.carRequests(showroomIds),
    queryFn: () => dealerAnalyticsService.getCarRequestAnalytics(showroomIds),
  });
}
