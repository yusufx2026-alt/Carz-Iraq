import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/stores/authStore';

/** The `profiles` row for the signed-in user -- server state, fetched/cached separately from the raw session (see authStore). */
export function useProfile() {
  const userId = useAuthStore((state) => state.session?.user.id);

  return useQuery({
    queryKey: queryKeys.profile.me(),
    queryFn: () => authService.fetchProfile(userId!),
    enabled: !!userId,
    staleTime: 5 * 60 * 1000,
  });
}
