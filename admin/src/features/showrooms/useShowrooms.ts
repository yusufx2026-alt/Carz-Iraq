import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getShowrooms, type ShowroomListParams } from '@/services/showrooms.service';

export function useShowrooms(params: ShowroomListParams) {
  return useQuery({
    queryKey: queryKeys.showrooms.list(params),
    queryFn: () => getShowrooms(params),
    placeholderData: keepPreviousData,
  });
}
