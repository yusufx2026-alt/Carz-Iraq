import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as carsService from '@/services/cars.service';
import type { CarListFilters, DealerInventoryTab } from '@/services/cars.service';
import type { CarInsert, CarUpdate } from '@/types/car';
import type { ListingStatusEnum } from '@/types/database.types';

export function usePublishedCars(filters: CarListFilters = {}) {
  return useQuery({
    queryKey: queryKeys.cars.list(filters),
    queryFn: () => carsService.listPublishedCars(filters),
  });
}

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
