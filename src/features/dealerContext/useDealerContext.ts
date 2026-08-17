import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/useAuth';
import { queryKeys } from '@/lib/query/keys';
import * as dealerContextService from '@/services/dealerContext.service';

/** The signed-in dealer's own showroom ids -- every dealer-side screen scopes its data to these. */
export function useMyShowroomIds() {
  const { userId, role } = useAuth();

  return useQuery({
    queryKey: queryKeys.dealerContext.showroomIds(userId ?? ''),
    queryFn: () =>
      dealerContextService.getMyShowroomIds(
        userId as string,
        role as 'DEALER_OWNER' | 'DEALER_STAFF',
      ),
    enabled: !!userId && (role === 'DEALER_OWNER' || role === 'DEALER_STAFF'),
  });
}
