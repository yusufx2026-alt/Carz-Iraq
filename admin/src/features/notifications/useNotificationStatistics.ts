import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getNotificationStatistics } from '@/services/notifications.service';

export function useNotificationStatistics() {
  return useQuery({
    queryKey: queryKeys.notifications.stats(),
    queryFn: getNotificationStatistics,
    staleTime: 30 * 1000,
  });
}
