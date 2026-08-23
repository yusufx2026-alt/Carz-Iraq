import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import * as subscriptionsService from '@/services/subscriptions.service';

export function useSubscriptionSummary(showroomId: string | null) {
  return useQuery({
    queryKey: queryKeys.subscriptions.summary(showroomId ?? ''),
    queryFn: () => subscriptionsService.getSubscriptionSummary(showroomId as string),
    enabled: !!showroomId,
  });
}

export function usePlans() {
  return useQuery({
    queryKey: queryKeys.subscriptions.plans(),
    queryFn: () => subscriptionsService.listPlans(),
    staleTime: 60 * 60 * 1000,
  });
}

export function usePayments(showroomId: string | null) {
  return useQuery({
    queryKey: queryKeys.subscriptions.payments(showroomId ?? ''),
    queryFn: () => subscriptionsService.listPayments(showroomId as string),
    enabled: !!showroomId,
  });
}

export function useRequestPlanChange() {
  return useMutation({
    mutationFn: ({ showroomId, requestedPlanId }: { showroomId: string; requestedPlanId: string }) =>
      subscriptionsService.requestPlanChange(showroomId, requestedPlanId),
  });
}
