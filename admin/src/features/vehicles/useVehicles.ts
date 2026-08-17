import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getVehicles, type VehicleListParams } from '@/services/vehicles.service';

export function useVehicles(params: VehicleListParams) {
  return useQuery({
    queryKey: queryKeys.vehicles.list(params),
    queryFn: () => getVehicles(params),
    placeholderData: keepPreviousData,
  });
}
