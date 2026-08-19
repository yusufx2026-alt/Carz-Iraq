import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as carRequestsService from '@/services/carRequests.service';
import type { CarRequestListTab, ReferenceImagePickerAsset } from '@/services/carRequests.service';
import type { CarRequestInsert } from '@/types/carRequest';

export function useMyCarRequests(customerId: string | null, tab: CarRequestListTab) {
  return useQuery({
    queryKey: queryKeys.carRequests.myList(tab),
    queryFn: () => carRequestsService.listMyCarRequests(customerId as string, tab),
    enabled: !!customerId,
  });
}

export function useCarRequestDetails(requestId: string) {
  return useQuery({
    queryKey: queryKeys.carRequests.detail(requestId),
    queryFn: () => carRequestsService.getCarRequestDetails(requestId),
  });
}

export function useSimilarActiveCarRequest(
  customerId: string | null,
  brandId: string | undefined,
  modelId: string | undefined,
) {
  return useQuery({
    queryKey: queryKeys.carRequests.similar(brandId ?? '', modelId ?? ''),
    queryFn: () =>
      carRequestsService.findSimilarActiveCarRequest(
        customerId as string,
        brandId as string,
        modelId as string,
      ),
    enabled: !!customerId && !!brandId && !!modelId,
  });
}

export function useUploadCarRequestReferenceImage() {
  return useMutation({
    mutationFn: ({ customerId, asset }: { customerId: string; asset: ReferenceImagePickerAsset }) =>
      carRequestsService.uploadCarRequestReferenceImage(customerId, asset),
  });
}

export function useDeleteCarRequestReferenceImage() {
  return useMutation({
    mutationFn: (path: string) => carRequestsService.deleteCarRequestReferenceImage(path),
  });
}

export function useCreateCarRequest() {
  return useMutation({
    mutationFn: (input: CarRequestInsert) => carRequestsService.createCarRequest(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.all() });
    },
  });
}

export function useCancelCarRequest() {
  return useMutation({
    mutationFn: (requestId: string) => carRequestsService.cancelCarRequest(requestId),
    onSuccess: (_data, requestId) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.detail(requestId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.all() });
    },
  });
}

export function useCloseCarRequest() {
  return useMutation({
    mutationFn: (requestId: string) => carRequestsService.closeCarRequest(requestId),
    onSuccess: (_data, requestId) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.detail(requestId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.all() });
    },
  });
}

export function useMarkCarRequestResponseViewed(requestId: string) {
  return useMutation({
    mutationFn: (responseId: string) => carRequestsService.markCarRequestResponseViewed(responseId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.carRequests.detail(requestId) });
    },
  });
}
