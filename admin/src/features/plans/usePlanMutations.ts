import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { createPlan, updatePlan, type PlanInput } from '@/services/plans.service';

export function usePlanMutations() {
  const queryClient = useQueryClient();
  const invalidate = () => void queryClient.invalidateQueries({ queryKey: queryKeys.plans.all() });

  const create = useMutation({
    mutationFn: (input: PlanInput) => createPlan(input),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ planId, input }: { planId: string; input: PlanInput }) =>
      updatePlan(planId, input),
    onSuccess: invalidate,
  });

  return { create, update };
}
