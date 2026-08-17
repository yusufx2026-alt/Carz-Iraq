import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getReportActivity } from '@/services/reports.service';

export function useReportActivity(reportId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reports.activity(reportId ?? ''),
    queryFn: () => getReportActivity(reportId!),
    enabled: !!reportId,
  });
}
