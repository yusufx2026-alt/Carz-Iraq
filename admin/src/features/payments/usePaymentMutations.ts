import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { verifyPayment } from '@/services/payments.service';

export function usePaymentMutations() {
  const queryClient = useQueryClient();
  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.payments.all() });

  const verify = useMutation({
    mutationFn: ({
      paymentId,
      decision,
      note,
    }: {
      paymentId: string;
      decision: 'SUCCEEDED' | 'FAILED' | 'REFUNDED';
      note?: string;
    }) => verifyPayment(paymentId, decision, note),
    onSuccess: invalidate,
  });

  return { verify };
}
