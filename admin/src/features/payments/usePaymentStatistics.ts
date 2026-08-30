import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getPaymentStatistics } from '@/services/payments.service';

export function usePaymentStatistics() {
  return useQuery({
    queryKey: queryKeys.payments.stats(),
    queryFn: getPaymentStatistics,
  });
}
