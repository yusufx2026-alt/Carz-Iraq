import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAuditLogs, type AuditListParams } from '@/services/audit.service';

export function useAuditLogs(params: AuditListParams) {
  return useQuery({
    queryKey: queryKeys.audit.list(params),
    queryFn: () => getAuditLogs(params),
    placeholderData: keepPreviousData,
  });
}
