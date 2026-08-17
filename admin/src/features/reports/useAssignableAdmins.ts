import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAssignableAdmins } from '@/services/reports.service';

export function useAssignableAdmins() {
  return useQuery({
    queryKey: queryKeys.reports.assignableAdmins(),
    queryFn: getAssignableAdmins,
    staleTime: 5 * 60 * 1000,
  });
}
