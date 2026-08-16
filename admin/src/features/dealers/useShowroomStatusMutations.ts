import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { approveShowroom, rejectShowroom, suspendShowroom } from '@/services/dealers.service';

export function useShowroomStatusMutations() {
  const queryClient = useQueryClient();

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.dealers.all() });

  const approve = useMutation({ mutationFn: approveShowroom, onSuccess: invalidate });
  const reject = useMutation({ mutationFn: rejectShowroom, onSuccess: invalidate });
  const suspend = useMutation({ mutationFn: suspendShowroom, onSuccess: invalidate });

  return { approve, reject, suspend };
}
