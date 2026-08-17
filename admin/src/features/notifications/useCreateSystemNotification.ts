import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { createSystemNotification } from '@/services/notifications.service';

export function useCreateSystemNotification() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createSystemNotification,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.audit.all() });
    },
  });
}
