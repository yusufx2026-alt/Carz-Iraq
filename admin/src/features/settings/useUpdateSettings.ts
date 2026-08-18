import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { updatePlatformSettings } from '@/services/settings.service';

/**
 * Grouped, per-category Save Changes (Prompt 25 §34) -- callers pass every
 * changed setting in the open category as one array, applied atomically by
 * update_platform_settings(). Also invalidates Audit: every applied item
 * writes a setting.updated entry (see settings.service.ts), so an open
 * Change History view picks it up immediately.
 */
export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updatePlatformSettings,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.audit.all() });
    },
  });
}
