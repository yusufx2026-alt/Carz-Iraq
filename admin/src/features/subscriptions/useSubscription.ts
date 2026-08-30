import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getSubscription } from '@/services/subscriptions.service';

export function useSubscription(subscriptionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.subscriptions.detail(subscriptionId ?? ''),
    queryFn: () => getSubscription(subscriptionId!),
    enabled: !!subscriptionId,
  });
}
