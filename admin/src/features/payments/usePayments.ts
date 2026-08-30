import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getPayments, type PaymentListParams } from '@/services/payments.service';

export function usePayments(params: PaymentListParams) {
  return useQuery({
    queryKey: queryKeys.payments.list(params),
    queryFn: () => getPayments(params),
    placeholderData: keepPreviousData,
  });
}
