import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getDealerActivity } from '@/services/dealers.service';

export function useDealerActivity(dealerId: string | undefined, showroomIds: string[] | undefined) {
  return useQuery({
    queryKey: queryKeys.dealers.activity(dealerId ?? '', showroomIds ?? []),
    queryFn: () => getDealerActivity(dealerId!, showroomIds!),
    enabled: !!dealerId && showroomIds !== undefined,
  });
}
