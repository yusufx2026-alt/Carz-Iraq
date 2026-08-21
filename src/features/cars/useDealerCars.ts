import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as carsService from '@/services/cars.service';
import type { DealerCarStatusFilter } from '@/services/cars.service';
import type { ListingStatusEnum } from '@/types/database.types';

function invalidateDealerCars() {
  void queryClient.invalidateQueries({ queryKey: queryKeys.cars.all() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.dealerHome.all() });
  // Root key, not summary(showroomId) -- a car mutation doesn't know which
  // showroom's usage count it just changed from here, and a partial
  // ['subscriptions'] key still correctly prefix-matches every cached
  // summary(...) query regardless of which showroom it was fetched for.
  void queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all() });
}

export function useDealerCars(showroomIds: string[], status: DealerCarStatusFilter, query: string) {
  return useQuery({
    queryKey: queryKeys.cars.dealerList(showroomIds, status, query),
    queryFn: () => carsService.listDealerCars({ showroomIds, status, query }),
    enabled: showroomIds.length > 0,
  });
}

export function useCreateDraftCar() {
  return useMutation({
    mutationFn: (input: carsService.CarCreateInput) => carsService.createDraftCar(input),
    onSuccess: invalidateDealerCars,
  });
}

export function useUpdateCar(carId: string) {
  return useMutation({
    mutationFn: (input: carsService.CarUpdateInput) => carsService.updateCar(carId, input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.detail(carId) });
      invalidateDealerCars();
    },
  });
}

export function useUpdateCarStatus(carId: string) {
  return useMutation({
    mutationFn: (status: ListingStatusEnum) => carsService.updateCarStatus(carId, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.detail(carId) });
      invalidateDealerCars();
    },
  });
}

export function useDeleteCar() {
  return useMutation({
    mutationFn: (carId: string) => carsService.deleteCar(carId),
    onSuccess: invalidateDealerCars,
  });
}

export function useSetCarFeatures(carId: string) {
  return useMutation({
    mutationFn: (featureIds: string[]) => carsService.setCarFeatures(carId, featureIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.detail(carId) });
    },
  });
}

export function useUploadCarImage(carId: string) {
  return useMutation({
    mutationFn: (params: {
      asset: carsService.CarImagePickerAsset;
      position: number;
      isCover: boolean;
    }) => carsService.uploadCarImage(carId, params.asset, params.position, params.isCover),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.detail(carId) });
    },
  });
}

export function useDeleteCarImage(carId: string) {
  return useMutation({
    mutationFn: (params: { imageId: string; storagePath: string }) =>
      carsService.deleteCarImage(params.imageId, params.storagePath),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.detail(carId) });
    },
  });
}

export function useReorderCarImages(carId: string) {
  return useMutation({
    mutationFn: (orderedImageIds: string[]) => carsService.reorderCarImages(carId, orderedImageIds),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.detail(carId) });
    },
  });
}

export function useSetCoverImage(carId: string) {
  return useMutation({
    mutationFn: (imageId: string) => carsService.setCoverImage(carId, imageId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.detail(carId) });
    },
  });
}
