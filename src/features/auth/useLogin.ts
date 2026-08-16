import { useMutation } from '@tanstack/react-query';

import type { LoginInput } from '@/schemas/auth.schema';
import * as authService from '@/services/auth.service';

export function useLogin() {
  return useMutation({
    mutationFn: (input: LoginInput) => authService.signInWithPassword(input.email, input.password),
  });
}
