import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getCarRequests, type CarRequestListParams } from '@/services/car-requests.service';

export function useCarRequests(params: CarRequestListParams) {
  return useQuery({
    queryKey: queryKeys.carRequests.list(params),
    queryFn: () => getCarRequests(params),
    placeholderData: keepPreviousData,
  });
}
