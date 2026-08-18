import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getPlatformSettings } from '@/services/settings.service';

/**
 * The single shared settings query -- every category tab reads from this
 * one cache entry (filtering client-side by `category`) rather than issuing
 * a query per tab, same "one query, many consumers" principle as
 * useUnreadCount(). useSettingsRealtime() invalidates this key whenever any
 * admin session updates or resets a setting.
 */
export function usePlatformSettings() {
  return useQuery({
    queryKey: queryKeys.settings.all(),
    queryFn: getPlatformSettings,
    staleTime: 60 * 1000,
  });
}
