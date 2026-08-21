import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as dealersService from '@/services/dealers.service';
import type { ShowroomBranchInsert, ShowroomUpdate } from '@/types/showroom';

export function useShowroomDetails(showroomId: string | null) {
  return useQuery({
    queryKey: showroomId ? queryKeys.showrooms.detail(showroomId) : queryKeys.showrooms.all(),
    queryFn: () => (showroomId ? dealersService.getShowroomDetails(showroomId) : Promise.reject('No showroomId')),
    enabled: !!showroomId,
  });
}

export function useUpdateShowroomDetails(showroomId: string) {
  return useMutation({
    mutationFn: (updates: ShowroomUpdate) =>
      dealersService.updateShowroomDetails(showroomId, updates),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.showrooms.detail(showroomId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.showrooms.all() });
    },
  });
}

export function useShowroomBranches(showroomId: string | null) {
  return useQuery({
    queryKey: showroomId ? queryKeys.showrooms.branches(showroomId) : ['showrooms', 'branches'],
    queryFn: () => (showroomId ? dealersService.listShowroomBranches(showroomId) : Promise.resolve([])),
    enabled: !!showroomId,
  });
}

export function useCreateShowroomBranch(showroomId: string) {
  return useMutation({
    mutationFn: (branch: ShowroomBranchInsert) => dealersService.createShowroomBranch(branch),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.showrooms.branches(showroomId) });
    },
  });
}

export function useUpdateShowroomBranch(showroomId: string) {
  return useMutation({
    mutationFn: ({ branchId, updates }: { branchId: string; updates: any }) =>
      dealersService.updateShowroomBranch(branchId, updates),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.showrooms.branches(showroomId) });
    },
  });
}



export function useShowroomPlanUsage(showroomId: string | null) {
  return useQuery({
    queryKey: showroomId ? queryKeys.dealerContext.subscription(showroomId) : ['dealerContext', 'subscription'],
    queryFn: () => (showroomId ? dealersService.getShowroomPlanUsage(showroomId) : Promise.reject('No showroomId')),
    enabled: !!showroomId,
  });
}

export function useSubscriptionPlans() {
  return useQuery({
    queryKey: ['subscriptionPlans'],
    queryFn: () => dealersService.listSubscriptionPlans(),
  });
}

export function useShowroomPayments(showroomId: string | null) {
  return useQuery({
    queryKey: showroomId ? queryKeys.dealerContext.invoices(showroomId) : ['dealerContext', 'invoices'],
    queryFn: () => (showroomId ? dealersService.listShowroomPayments(showroomId) : Promise.resolve([])),
    enabled: !!showroomId,
  });
}

export function useShowroomAnalyticsSummary(showroomId: string | null) {
  return useQuery({
    queryKey: showroomId ? queryKeys.dealerContext.analytics(showroomId) : ['dealerContext', 'analytics'],
    queryFn: () =>
      showroomId ? dealersService.getShowroomAnalyticsSummary(showroomId) : Promise.reject('No showroomId'),
    enabled: !!showroomId,
  });
}
