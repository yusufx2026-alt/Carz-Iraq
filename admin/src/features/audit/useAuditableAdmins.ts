import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAuditableAdmins } from '@/services/audit.service';

export function useAuditableAdmins() {
  return useQuery({
    queryKey: queryKeys.audit.auditableAdmins(),
    queryFn: getAuditableAdmins,
  });
}
