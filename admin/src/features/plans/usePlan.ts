import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getPlan } from '@/services/plans.service';

export function usePlan(planId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.plans.detail(planId ?? ''),
    queryFn: () => getPlan(planId!),
    enabled: !!planId,
  });
}
