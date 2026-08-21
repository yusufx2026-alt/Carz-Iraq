import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  getSubscription,
  getSubscriptionPayments,
} from '@/services/billing.service';

export function useSubscription(subscriptionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.billing.subscriptions.detail(subscriptionId ?? ''),
    queryFn: () => getSubscription(subscriptionId!),
    enabled: Boolean(subscriptionId),
  });
}

export function useSubscriptionPayments(subscriptionId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.billing.subscriptions.payments(subscriptionId ?? ''),
    queryFn: () => getSubscriptionPayments(subscriptionId!),
    enabled: Boolean(subscriptionId),
  });
}
