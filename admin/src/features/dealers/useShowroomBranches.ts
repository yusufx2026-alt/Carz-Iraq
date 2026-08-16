import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getShowroomBranches } from '@/services/dealers.service';

/** `showroomIds` is `undefined` while the parent showrooms query hasn't resolved yet -- an empty array is a valid "resolved, zero showrooms" state. */
export function useShowroomBranches(showroomIds: string[] | undefined) {
  return useQuery({
    queryKey: queryKeys.dealers.branches(showroomIds ?? []),
    queryFn: () => getShowroomBranches(showroomIds!),
    enabled: showroomIds !== undefined,
  });
}
