import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getShowroomStaff } from '@/services/dealers.service';

export function useShowroomStaff(showroomIds: string[] | undefined) {
  return useQuery({
    queryKey: queryKeys.dealers.staff(showroomIds ?? []),
    queryFn: () => getShowroomStaff(showroomIds!),
    enabled: showroomIds !== undefined,
  });
}
