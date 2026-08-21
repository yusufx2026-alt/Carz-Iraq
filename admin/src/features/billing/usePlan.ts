import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getSubscriptionPlan } from '@/services/billing.service';

export function usePlan(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.billing.plans.detail(planId ?? ''),
    queryFn: () => getSubscriptionPlan(planId!),
    enabled: Boolean(planId),
  });
}
