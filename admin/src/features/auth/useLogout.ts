import { useMutation } from '@tanstack/react-query';

import { queryClient } from '@/lib/queryClient';
import * as authService from '@/services/auth.service';

export function useLogout() {
  return useMutation({
    mutationFn: authService.signOut,
    onSuccess: () => queryClient.clear(),
  });
}
