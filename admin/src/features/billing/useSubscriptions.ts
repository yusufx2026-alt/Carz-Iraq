import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getSubscriptions, type SubscriptionListParams } from '@/services/billing.service';

export function useSubscriptions(params: SubscriptionListParams) {
  return useQuery({
    queryKey: queryKeys.billing.subscriptions.list(params),
    queryFn: () => getSubscriptions(params),
    placeholderData: keepPreviousData,
  });
}
