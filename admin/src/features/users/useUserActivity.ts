import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getUserActivity } from '@/services/users.service';

export function useUserActivity(userId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.users.activity(userId ?? ''),
    queryFn: () => getUserActivity(userId!),
    enabled: !!userId,
  });
}
