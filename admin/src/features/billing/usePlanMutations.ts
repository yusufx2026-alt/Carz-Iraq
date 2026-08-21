import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  createSubscriptionPlan,
  updateSubscriptionPlan,
  type CreatePlanInput,
  type UpdatePlanInput,
} from '@/services/billing.service';
import { toast } from '@/stores/toastStore';

export function useCreatePlan() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (input: CreatePlanInput) => createSubscriptionPlan(input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.billing.plans.all() });
      toast.success('Plan created successfully.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to create plan.');
    },
  });
}

export function useUpdatePlan(planId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (input: UpdatePlanInput) => updateSubscriptionPlan(planId, input),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: queryKeys.billing.plans.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.billing.plans.detail(planId) });
      toast.success('Plan updated successfully.');
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Failed to update plan.');
    },
  });
}
