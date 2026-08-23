import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { brandsService, type Brand, type BrandInsert, type BrandUpdate } from '@/services/brands.service';

export function useBrands() {
  return useQuery<Brand[]>({
    queryKey: queryKeys.brands.list(),
    queryFn: () => brandsService.listBrands(),
  });
}

export function useCreateBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: BrandInsert) => brandsService.createBrand(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.brands.all() });
    },
  });
}

export function useUpdateBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: BrandUpdate }) =>
      brandsService.updateBrand(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.brands.all() });
    },
  });
}

export function useDeleteBrand() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => brandsService.deleteBrand(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.brands.all() });
    },
  });
}

export function useUploadBrandLogo() {
  return useMutation({
    mutationFn: (file: File) => brandsService.uploadBrandLogo(file),
  });
}
