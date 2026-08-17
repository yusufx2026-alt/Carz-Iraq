import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  getAdminNotifications,
  type NotificationListParams,
} from '@/services/notifications.service';

export function useAdminNotifications(params: NotificationListParams) {
  return useQuery({
    queryKey: queryKeys.notifications.list(params),
    queryFn: () => getAdminNotifications(params),
    placeholderData: keepPreviousData,
  });
}
