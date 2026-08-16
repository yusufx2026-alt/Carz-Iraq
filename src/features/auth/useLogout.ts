import { useMutation } from '@tanstack/react-query';

import { queryClient } from '@/lib/query/queryClient';
import * as authService from '@/services/auth.service';

export function useLogout() {
  return useMutation({
    mutationFn: authService.signOut,
    onSuccess: () => queryClient.clear(),
  });
}
