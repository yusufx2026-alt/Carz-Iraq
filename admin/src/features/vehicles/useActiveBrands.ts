import { useQuery } from '@tanstack/react-query';

import { getActiveBrands } from '@/services/vehicles.service';

export function useActiveBrands() {
  return useQuery({
    queryKey: ['brands', 'active'] as const,
    queryFn: getActiveBrands,
    staleTime: 5 * 60 * 1000,
  });
}
