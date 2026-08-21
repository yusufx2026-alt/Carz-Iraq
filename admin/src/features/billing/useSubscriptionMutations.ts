import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { updateSubscriptionStatus } from '@/services/billing.service';
import { toast } from '@/stores/toastStore';

type SubscriptionAction = 'SUSPEND' | 'CANCEL' | 'REACTIVATE';

interface MutationVars {
  action: SubscriptionAction;
  reason?: string;
}

const ACTION_LABELS: Record<SubscriptionAction, string> = {
  SUSPEND: 'suspended',
  CANCEL: 'cancelled',
  REACTIVATE: 'reactivated',
};

export function useSubscriptionMutations(subscriptionId: string) {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: ({ action, reason }: MutationVars) =>
      updateSubscriptionStatus(subscriptionId, action, reason),
    onSuccess: (_, { action }) => {
      void qc.invalidateQueries({ queryKey: queryKeys.billing.subscriptions.all() });
      void qc.invalidateQueries({
        queryKey: queryKeys.billing.subscriptions.detail(subscriptionId),
      });
      toast.success(`Subscription ${ACTION_LABELS[action]} successfully.`);
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Action failed. Please try again.');
    },
  });
}
