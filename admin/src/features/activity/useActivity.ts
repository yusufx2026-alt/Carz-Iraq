import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getActivity, type ActivityListParams } from '@/services/activity.service';

export function useActivity(params: ActivityListParams) {
  return useQuery({
    queryKey: queryKeys.activity.list(params),
    queryFn: () => getActivity(params),
    placeholderData: keepPreviousData,
  });
}
