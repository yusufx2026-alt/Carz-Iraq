import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getUsers, type UserListParams } from '@/services/users.service';

export function useUsers(params: UserListParams) {
  return useQuery({
    queryKey: queryKeys.users.list(params),
    queryFn: () => getUsers(params),
    // Keeps the current page's rows on screen while the next page loads,
    // instead of flashing back to a loading skeleton on every page/filter
    // change -- standard TanStack Query pagination pattern.
    placeholderData: keepPreviousData,
  });
}
