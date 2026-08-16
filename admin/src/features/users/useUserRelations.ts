import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getUserRelations } from '@/services/users.service';
import type { Profile } from '@/types/profile';

export function useUserRelations(user: Profile | undefined) {
  return useQuery({
    queryKey: queryKeys.users.relations(user?.id ?? ''),
    queryFn: () => getUserRelations(user!),
    enabled: !!user,
  });
}
