import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getVehicle } from '@/services/vehicles.service';

export function useVehicle(carId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicles.detail(carId ?? ''),
    queryFn: () => getVehicle(carId!),
    enabled: !!carId,
  });
}
