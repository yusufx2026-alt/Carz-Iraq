import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import * as dealerHomeService from '@/services/dealerHome.service';

export function useDealerKpis(showroomIds: string[]) {
  return useQuery({
    queryKey: queryKeys.dealerHome.kpis(showroomIds),
    queryFn: () => dealerHomeService.getDealerKpis(showroomIds),
    enabled: showroomIds.length > 0,
  });
}

export function useVehiclePerformance(showroomIds: string[]) {
  return useQuery({
    queryKey: queryKeys.dealerHome.performance(showroomIds),
    queryFn: () => dealerHomeService.getVehiclePerformance(showroomIds),
    enabled: showroomIds.length > 0,
  });
}

export function useDealerRecentActivity(showroomIds: string[]) {
  return useQuery({
    queryKey: queryKeys.dealerHome.activity(showroomIds),
    queryFn: () => dealerHomeService.getRecentActivity(showroomIds),
    enabled: showroomIds.length > 0,
  });
}
