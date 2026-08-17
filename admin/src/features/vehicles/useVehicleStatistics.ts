import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getVehicleStatistics } from '@/services/vehicles.service';

export function useVehicleStatistics() {
  return useQuery({
    queryKey: queryKeys.vehicles.stats(),
    queryFn: getVehicleStatistics,
    staleTime: 60 * 1000,
  });
}
