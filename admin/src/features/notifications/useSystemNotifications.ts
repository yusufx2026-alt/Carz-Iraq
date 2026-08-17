import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getSystemNotifications } from '@/services/notifications.service';

export function useSystemNotifications(page: number, pageSize: number) {
  return useQuery({
    queryKey: queryKeys.notifications.systemList(page),
    queryFn: () => getSystemNotifications(page, pageSize),
    placeholderData: keepPreviousData,
  });
}
