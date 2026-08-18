import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { resetPlatformSettings } from '@/services/settings.service';

/** Reset to Default (Prompt 25 §41), confirmation-gated in the UI. Same invalidation as useUpdateSettings -- a reset is also audited (setting.reset). */
export function useResetSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: resetPlatformSettings,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.audit.all() });
    },
  });
}
