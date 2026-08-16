import { useMutation } from '@tanstack/react-query';

import type { RegisterInput } from '@/schemas/auth.schema';
import * as authService from '@/services/auth.service';

export function useRegister() {
  return useMutation({
    mutationFn: (input: RegisterInput) =>
      authService.signUp({
        email: input.email,
        password: input.password,
        fullName: input.fullName,
        accountType: input.accountType,
      }),
  });
}
