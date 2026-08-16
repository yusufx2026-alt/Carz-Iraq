import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getDealers, type DealerListParams } from '@/services/dealers.service';

export function useDealers(params: DealerListParams) {
  return useQuery({
    queryKey: queryKeys.dealers.list(params),
    queryFn: () => getDealers(params),
    placeholderData: keepPreviousData,
  });
}
