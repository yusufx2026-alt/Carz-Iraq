import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getReports, type ReportListParams } from '@/services/reports.service';

export function useReports(params: ReportListParams) {
  return useQuery({
    queryKey: queryKeys.reports.list(params),
    queryFn: () => getReports(params),
    placeholderData: keepPreviousData,
  });
}
