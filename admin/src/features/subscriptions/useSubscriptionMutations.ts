import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  cancelSubscription,
  reactivateSubscription,
  suspendSubscription,
} from '@/services/subscriptions.service';

export function useSubscriptionMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all() });

  const suspend = useMutation({ mutationFn: suspendSubscription, onSuccess: invalidate });
  const cancel = useMutation({ mutationFn: cancelSubscription, onSuccess: invalidate });
  const reactivate = useMutation({ mutationFn: reactivateSubscription, onSuccess: invalidate });

  return { suspend, cancel, reactivate };
}
