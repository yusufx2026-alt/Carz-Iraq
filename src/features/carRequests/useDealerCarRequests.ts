import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as carRequestsService from '@/services/carRequests.service';
import type {
  CreateCarRequestResponseInput,
  DealerCarRequestTab,
} from '@/services/carRequests.service';

export function useMatchedCarRequests(showroomIds: string[], tab: DealerCarRequestTab) {
  return useQuery({
    queryKey: queryKeys.carRequests.dealerList(showroomIds, tab),
    queryFn: () => carRequestsService.listMatchedCarRequests(showroomIds, tab),
    enabled: showroomIds.length > 0,
  });
}

export function useCarRequestForDealer(requestId: string) {
  return useQuery({
    queryKey: queryKeys.carRequests.detail(requestId),
    queryFn: () => carRequestsService.getCarRequestForDealer(requestId),
  });
}

export function useRespondableVehicles(showroomIds: string[]) {
  return useQuery({
    queryKey: queryKeys.carRequests.respondableVehicles(showroomIds),
    queryFn: () => carRequestsService.listRespondableVehicles(showroomIds),
    enabled: showroomIds.length > 0,
  });
}

export function useCreateCarRequestResponse(requestId: string) {
  return useMutation({
    mutationFn: (input: CreateCarRequestResponseInput) =>
      carRequestsService.createCarRequestResponse(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.detail(requestId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.all() });
    },
  });
}

export function useWithdrawCarRequestResponse(requestId: string) {
  return useMutation({
    mutationFn: (responseId: string) => carRequestsService.withdrawCarRequestResponse(responseId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.detail(requestId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.all() });
    },
  });
}
