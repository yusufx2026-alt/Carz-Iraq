import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getDealerStatistics } from '@/services/dealers.service';

export function useDealerStatistics() {
  return useQuery({
    queryKey: queryKeys.dealers.stats(),
    queryFn: getDealerStatistics,
    staleTime: 60 * 1000,
  });
}
