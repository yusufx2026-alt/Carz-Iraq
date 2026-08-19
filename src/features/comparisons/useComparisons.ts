import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as comparisonsService from '@/services/comparisons.service';

export function useComparisonCars(profileId: string | null) {
  return useQuery({
    queryKey: queryKeys.comparisons.all(),
    queryFn: () => comparisonsService.listComparisonCars(profileId as string),
    enabled: !!profileId,
  });
}

export function useIsInComparison(profileId: string | null, carId: string) {
  return useQuery({
    queryKey: queryKeys.comparisons.isInComparison(carId),
    queryFn: () => comparisonsService.isInComparison(profileId as string, carId),
    enabled: !!profileId,
  });
}

export function useAddToComparison() {
  return useMutation({
    mutationFn: (input: { profileId: string; carId: string }) =>
      comparisonsService.addToComparison(input.profileId, input.carId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.comparisons.all() });
    },
  });
}

export function useRemoveFromComparison() {
  return useMutation({
    mutationFn: (input: { profileId: string; carId: string }) =>
      comparisonsService.removeFromComparison(input.profileId, input.carId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.comparisons.all() });
    },
  });
}

export function useClearComparison() {
  return useMutation({
    mutationFn: (profileId: string) => comparisonsService.clearComparison(profileId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.comparisons.all() });
    },
  });
}
