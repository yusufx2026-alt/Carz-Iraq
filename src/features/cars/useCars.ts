<<<<<<< HEAD
import { useMutation, useQuery } from '@tanstack/react-query';
=======
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as carsService from '@/services/cars.service';
<<<<<<< HEAD
import type { CarListFilters, DealerInventoryTab } from '@/services/cars.service';
import type { CarInsert, CarUpdate } from '@/types/car';
import type { ListingStatusEnum } from '@/types/database.types';

export function usePublishedCars(filters: CarListFilters = {}) {
  return useQuery({
    queryKey: queryKeys.cars.list(filters),
    queryFn: () => carsService.listPublishedCars(filters),
  });
}
=======
import type { CarListFilters, CarSortOption } from '@/services/cars.service';
import type { Car } from '@/types/car';
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

export function useCar(carId: string) {
  return useQuery({
    queryKey: queryKeys.cars.detail(carId),
    queryFn: () => carsService.getCarById(carId),
    enabled: !!carId,
  });
}

export function useShowroomInventory(showroomId: string | null, tab: DealerInventoryTab = 'all') {
  return useQuery({
    queryKey: showroomId ? ['cars', 'inventory', showroomId, tab] : ['cars', 'inventory'],
    queryFn: () => (showroomId ? carsService.listShowroomInventory(showroomId, tab) : Promise.resolve([])),
    enabled: !!showroomId,
  });
}

export function useCreateCarListing() {
  return useMutation({
    mutationFn: ({
      car,
      images,
    }: {
      car: CarInsert;
      images?: { storage_path: string; is_cover: boolean; position: number }[];
    }) => carsService.createCarListing(car, images),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.all() });
    },
  });
}

export function useUpdateCarListing() {
  return useMutation({
    mutationFn: ({ carId, updates }: { carId: string; updates: CarUpdate }) =>
      carsService.updateCarListing(carId, updates),
    onSuccess: (_, { carId }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.detail(carId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.all() });
    },
  });
}

export function useUpdateCarStatus() {
  return useMutation({
    mutationFn: ({ carId, status }: { carId: string; status: ListingStatusEnum }) =>
      carsService.updateCarStatus(carId, status),
    onSuccess: (_, { carId }) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.detail(carId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.all() });
    },
  });
}

export function useDuplicateCarListing() {
  return useMutation({
    mutationFn: ({ carId, createdBy }: { carId: string; createdBy: string }) =>
      carsService.duplicateCarListing(carId, createdBy),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.all() });
    },
  });
}

export function useDeleteCarListing() {
  return useMutation({
    mutationFn: (carId: string) => carsService.deleteCarListing(carId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.all() });
    },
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
