import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getPlans } from '@/services/plans.service';

export function usePlans() {
  return useQuery({
    queryKey: queryKeys.plans.list(),
    queryFn: getPlans,
  });
}
