import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getPayments, type PaymentListParams } from '@/services/billing.service';

export function usePayments(params: PaymentListParams) {
  return useQuery({
    queryKey: queryKeys.billing.payments.list(params),
    queryFn: () => getPayments(params),
    placeholderData: keepPreviousData,
  });
}
