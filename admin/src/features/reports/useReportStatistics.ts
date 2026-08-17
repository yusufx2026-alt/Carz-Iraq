import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getReportStatistics } from '@/services/reports.service';

export function useReportStatistics() {
  return useQuery({
    queryKey: queryKeys.reports.stats(),
    queryFn: getReportStatistics,
    staleTime: 60 * 1000,
  });
}
