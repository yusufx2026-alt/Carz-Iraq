import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

import { queryKeys } from '@/lib/queryKeys';

/**
 * Backs the page's manual "Refresh" control (Prompt 24 §37: manual refresh
 * + a "Last updated" timestamp, since none of the chart-heavy domain
 * queries refetch on their own between staleTime windows). Invalidates the
 * whole analytics query family regardless of the currently selected range.
 */
export function useRefreshAnalytics() {
  const queryClient = useQueryClient();
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(() => new Date());

  const refresh = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: queryKeys.analytics.all() });
    setLastRefreshedAt(new Date());
  }, [queryClient]);

  return { refresh, lastRefreshedAt };
}
