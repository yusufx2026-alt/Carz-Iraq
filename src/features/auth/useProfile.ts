import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as authService from '@/services/auth.service';
import { useAuthStore } from '@/stores/authStore';
import type { ProfileUpdate } from '@/types/profile';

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

export function useUpdateProfile(userId: string | null) {
  return useMutation({
    mutationFn: (updates: ProfileUpdate) => authService.updateProfile(userId as string, updates),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
    },
  });
}

export function useUpdatePassword() {
  return useMutation({
    mutationFn: (password: string) => authService.updatePassword(password),
  });
}

export function useUploadAvatar(userId: string | null) {
  const updateProfileMutation = useUpdateProfile(userId);

  return useMutation({
    mutationFn: async (asset: { uri: string; mimeType?: string | null }) => {
      const path = await authService.uploadAvatar(userId as string, asset);
      return updateProfileMutation.mutateAsync({ avatar_url: path });
    },
  });
}
