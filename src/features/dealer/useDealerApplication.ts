import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as dealerApplicationService from '@/services/dealerApplication.service';

export function useMyDealerApplication(ownerId: string | null) {
  return useQuery({
    queryKey: queryKeys.dealerApplication.mine(ownerId ?? ''),
    queryFn: () => dealerApplicationService.getMyDealerApplication(ownerId!),
    enabled: !!ownerId,
  });
}

export function useSubmitDealerApplication(ownerId: string | null) {
  return useMutation({
    mutationFn: (input: Omit<dealerApplicationService.DealerApplicationInput, 'ownerId'>) =>
      dealerApplicationService.submitDealerApplication({ ...input, ownerId: ownerId as string }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.dealerApplication.mine(ownerId ?? ''),
      });
    },
  });
}

export function useUpdateDealerInfo(ownerId: string | null) {
  return useMutation({
    mutationFn: (params: {
      dealerId: string;
      input: dealerApplicationService.UpdateDealerInfoInput;
    }) => dealerApplicationService.updateDealerInfo(params.dealerId, params.input),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.dealerApplication.mine(ownerId ?? ''),
      });
    },
  });
}

export function useResubmitShowroom(ownerId: string | null) {
  return useMutation({
    mutationFn: (params: {
      showroomId: string;
      updates: dealerApplicationService.ResubmitShowroomInput;
    }) => dealerApplicationService.resubmitShowroom(params.showroomId, params.updates),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.dealerApplication.mine(ownerId ?? ''),
      });
    },
  });
}
