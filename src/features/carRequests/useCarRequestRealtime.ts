import { useEffect } from 'react';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as carRequestsService from '@/services/carRequests.service';

/**
 * Mounted only by the one open request-detail screen that needs it (§42) --
 * not a global subscription. A new response arriving or the request's own
 * status changing both just invalidate the detail query; TanStack Query
 * re-fetches and the screen re-renders with live data.
 */
export function useCarRequestRealtime(requestId: string) {
  useEffect(() => {
    const unsubscribe = carRequestsService.subscribeToCarRequestUpdates(requestId, () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.detail(requestId) });
    });
    return unsubscribe;
  }, [requestId]);
}
