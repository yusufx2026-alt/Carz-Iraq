import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getUserStatistics } from '@/services/users.service';

export function useUserStatistics() {
  return useQuery({
    queryKey: queryKeys.users.stats(),
    queryFn: getUserStatistics,
    staleTime: 60 * 1000,
  });
}
