import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getRecentActivity } from '@/services/activity.service';

export function useRecentActivity(limit = 5) {
  return useQuery({
    queryKey: queryKeys.activity.recent(limit),
    queryFn: () => getRecentActivity(limit),
    staleTime: 30 * 1000,
  });
}
