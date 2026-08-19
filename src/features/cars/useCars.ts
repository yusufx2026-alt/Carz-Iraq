import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import * as carsService from '@/services/cars.service';
import type { CarListFilters, CarSortOption } from '@/services/cars.service';
import type { Car } from '@/types/car';

export function useCar(carId: string) {
  return useQuery({
    queryKey: queryKeys.cars.detail(carId),
    queryFn: () => carsService.getCarById(carId),
  });
}

/** Explore's results list -- infinite scroll via TanStack Query's own page-param mechanism, not a hand-rolled "load more" offset tracked in component state. */
export function useSearchCars(filters: CarListFilters, sort: CarSortOption) {
  return useInfiniteQuery({
    queryKey: queryKeys.cars.list({ filters, sort }),
    queryFn: ({ pageParam }) => carsService.searchCars({ filters, sort, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _allPages, lastPageParam) =>
      lastPage.hasMore ? lastPageParam + 1 : undefined,
  });
}

export function useSimilarCars(car: Car | undefined) {
  return useQuery({
    queryKey: queryKeys.cars.similar(car?.id ?? ''),
    queryFn: () => carsService.listSimilarCars(car as Car),
    enabled: !!car,
  });
}

/** A showroom's own detail page shows its most recent listings, not an infinite-scroll browse -- Explore is the primary discovery surface for that. One page is enough here. */
export function useShowroomVehicles(showroomId: string) {
  return useQuery({
    queryKey: queryKeys.cars.list({ showroomId, sort: 'newest' as const }),
    queryFn: async () => {
      const result = await carsService.searchCars({
        filters: { showroomId },
        sort: 'newest',
        page: 0,
      });
      return result.cars;
    },
  });
}
