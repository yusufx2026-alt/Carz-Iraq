import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getReport } from '@/services/reports.service';

export function useReport(reportId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reports.detail(reportId ?? ''),
    queryFn: () => getReport(reportId!),
    enabled: !!reportId,
  });
}
