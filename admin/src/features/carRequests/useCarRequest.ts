import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getCarRequest } from '@/services/carRequests.service';

export function useCarRequest(requestId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.carRequests.detail(requestId ?? ''),
    queryFn: () => getCarRequest(requestId!),
    enabled: !!requestId,
  });
}
