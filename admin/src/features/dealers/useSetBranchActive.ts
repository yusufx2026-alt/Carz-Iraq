import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { setBranchActive } from '@/services/dealers.service';

export function useSetBranchActive() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ branchId, isActive }: { branchId: string; isActive: boolean }) =>
      setBranchActive(branchId, isActive),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: queryKeys.dealers.all() }),
  });
}
