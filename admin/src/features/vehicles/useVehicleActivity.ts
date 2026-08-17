import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getVehicleActivity } from '@/services/vehicles.service';

export function useVehicleActivity(carId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.vehicles.activity(carId ?? ''),
    queryFn: () => getVehicleActivity(carId!),
    enabled: !!carId,
  });
}
