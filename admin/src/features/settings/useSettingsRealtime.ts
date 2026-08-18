import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';

import { queryKeys } from '@/lib/queryKeys';
import { subscribeToPlatformSettings } from '@/services/settings.service';

/**
 * Mounted from SettingsPage only (not app-wide like notifications) -- Prompt
 * 25 §36: a setting changed in one Admin session must invalidate every
 * other open Admin session's view, but only while that session actually has
 * Settings open, mirroring useAnalyticsRealtime()'s page-scoped reasoning.
 */
export function useSettingsRealtime() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const unsubscribe = subscribeToPlatformSettings(() => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.settings.all() });
    });

    return unsubscribe;
  }, [queryClient]);
}
