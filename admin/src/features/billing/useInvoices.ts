import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getInvoices, type InvoiceListParams } from '@/services/billing.service';

export function useInvoices(params: InvoiceListParams) {
  return useQuery({
    queryKey: queryKeys.billing.invoices.list(params),
    queryFn: () => getInvoices(params),
    placeholderData: keepPreviousData,
  });
}
