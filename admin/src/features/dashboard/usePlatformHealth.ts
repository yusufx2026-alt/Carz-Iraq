import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { checkPlatformHealth } from '@/services/platformHealth.service';

export function usePlatformHealth() {
  return useQuery({
    queryKey: queryKeys.platformHealth.all(),
    queryFn: checkPlatformHealth,
    staleTime: 30 * 1000,
    refetchOnWindowFocus: false,
  });
}
