import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  approveDealer,
  reactivateDealer,
  rejectDealer,
  suspendDealer,
} from '@/services/dealers.service';

/**
 * Grouped rather than one hook per action (unlike Users' separate
 * useSuspendUser/useReactivateUser) because all four share the exact same
 * invalidation and are always used together on the same detail page --
 * each is still its own real useMutation(), called unconditionally here.
 */
export function useDealerVerificationMutations() {
  const queryClient = useQueryClient();

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.dealers.all() });

  const approve = useMutation({ mutationFn: approveDealer, onSuccess: invalidate });
  const reject = useMutation({
    mutationFn: ({ dealerId, reason }: { dealerId: string; reason: string }) =>
      rejectDealer(dealerId, reason),
    onSuccess: invalidate,
  });
  const suspend = useMutation({
    mutationFn: ({ dealerId, reason }: { dealerId: string; reason: string }) =>
      suspendDealer(dealerId, reason),
    onSuccess: invalidate,
  });
  const reactivate = useMutation({ mutationFn: reactivateDealer, onSuccess: invalidate });

  return { approve, reject, suspend, reactivate };
}
