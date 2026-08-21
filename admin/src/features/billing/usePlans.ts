import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getSubscriptionPlans, type PlanListParams } from '@/services/billing.service';

export function usePlans(params: PlanListParams) {
  return useQuery({
    queryKey: queryKeys.billing.plans.list(params),
    queryFn: () => getSubscriptionPlans(params),
    placeholderData: keepPreviousData,
  });
}
