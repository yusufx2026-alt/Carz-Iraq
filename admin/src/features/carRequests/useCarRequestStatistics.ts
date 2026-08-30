import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getCarRequestStatistics } from '@/services/carRequests.service';

export function useCarRequestStatistics() {
  return useQuery({
    queryKey: queryKeys.carRequests.stats(),
    queryFn: getCarRequestStatistics,
  });
}
