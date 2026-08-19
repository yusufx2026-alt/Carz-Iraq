import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import * as showroomsService from '@/services/showrooms.service';

export function useApprovedShowrooms() {
  return useQuery({
    queryKey: queryKeys.showrooms.list(),
    queryFn: showroomsService.listApprovedShowrooms,
    staleTime: 5 * 60 * 1000,
  });
}

export function useShowroomDetail(showroomId: string) {
  return useQuery({
    queryKey: queryKeys.showrooms.detail(showroomId),
    queryFn: () => showroomsService.getShowroomById(showroomId),
  });
}

export function useShowroomBranches(showroomId: string) {
  return useQuery({
    queryKey: queryKeys.showrooms.branches(showroomId),
    queryFn: () => showroomsService.listShowroomBranches(showroomId),
  });
}
