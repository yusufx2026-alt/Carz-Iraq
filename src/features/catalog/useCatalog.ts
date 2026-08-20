import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import * as catalogService from '@/services/catalog.service';

export function useBrands() {
  return useQuery({
    queryKey: queryKeys.catalog.brands(),
    queryFn: catalogService.listBrands,
  });
}

export function useModels(brandId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.catalog.models(brandId),
    queryFn: () => catalogService.listModels(brandId as string),
    enabled: !!brandId,
  });
}

export function useFeatures() {
  return useQuery({
    queryKey: queryKeys.catalog.features(),
    queryFn: catalogService.listFeatures,
    staleTime: 60 * 60 * 1000,
  });
}
