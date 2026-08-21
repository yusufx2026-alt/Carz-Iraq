import { useEffect } from 'react';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as notificationsService from '@/services/notifications.service';

/**
 * Mounted once per role's root layout (see app/(customer)/_layout.tsx), not
 * per-screen: a notification can arrive while the user is anywhere in the
 * app, not just while the Notification Center happens to be open. A new row
 * just invalidates the shared notifications queries; TanStack Query
 * re-fetches and the badge/list update on their own.
 */
export function useNotificationsRealtime(profileId: string | null) {
  useEffect(() => {
    if (!profileId) return;

    const unsubscribe = notificationsService.subscribeToOwnNotifications(profileId, () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.all() });
    });
    return unsubscribe;
  }, [profileId]);
}
