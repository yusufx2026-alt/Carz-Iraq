import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getDealer } from '@/services/dealers.service';

export function useDealer(dealerId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.dealers.detail(dealerId ?? ''),
    queryFn: () => getDealer(dealerId!),
    enabled: !!dealerId,
  });
}
