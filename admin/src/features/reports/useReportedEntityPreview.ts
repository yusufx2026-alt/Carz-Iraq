import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getReportedEntityPreview } from '@/services/reports.service';
import type { ReportTargetTypeEnum } from '@/types/database.types';

export function useReportedEntityPreview(
  targetType: ReportTargetTypeEnum | undefined,
  targetId: string | undefined,
  reportId: string | undefined,
) {
  return useQuery({
    queryKey: queryKeys.reports.entityPreview(targetType ?? '', targetId ?? '', reportId ?? ''),
    queryFn: () => getReportedEntityPreview(targetType!, targetId!, reportId!),
    enabled: !!targetType && !!targetId && !!reportId,
  });
}
