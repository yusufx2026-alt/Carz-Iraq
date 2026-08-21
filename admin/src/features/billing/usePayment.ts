import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getPayment } from '@/services/billing.service';

export function usePayment(paymentId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.billing.payments.detail(paymentId ?? ''),
    queryFn: () => getPayment(paymentId!),
    enabled: Boolean(paymentId),
  });
}
