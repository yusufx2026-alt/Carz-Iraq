import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getDealerVehicleCounts } from '@/services/dealers.service';

export function useDealerVehicleCounts(showroomIds: string[] | undefined) {
  return useQuery({
    queryKey: queryKeys.dealers.vehicleCounts(showroomIds ?? []),
    queryFn: () => getDealerVehicleCounts(showroomIds!),
    enabled: showroomIds !== undefined,
  });
}
