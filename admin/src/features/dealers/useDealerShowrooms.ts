import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getDealerShowrooms } from '@/services/dealers.service';

export function useDealerShowrooms(dealerId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.dealers.showrooms(dealerId ?? ''),
    queryFn: () => getDealerShowrooms(dealerId!),
    enabled: !!dealerId,
  });
}
