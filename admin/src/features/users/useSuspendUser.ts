import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { suspendUser } from '@/services/users.service';

export function useSuspendUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) =>
      suspendUser(userId, reason),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.users.all() });
      queryClient.setQueryData(queryKeys.users.detail(updated.id), updated);
    },
  });
}
