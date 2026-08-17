import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getReportNotes } from '@/services/reports.service';

export function useReportNotes(reportId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.reports.notes(reportId ?? ''),
    queryFn: () => getReportNotes(reportId!),
    enabled: !!reportId,
  });
}
