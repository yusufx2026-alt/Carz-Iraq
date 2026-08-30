import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getSubscriptionStatistics } from '@/services/subscriptions.service';

export function useSubscriptionStatistics() {
  return useQuery({
    queryKey: queryKeys.subscriptions.stats(),
    queryFn: getSubscriptionStatistics,
  });
}
