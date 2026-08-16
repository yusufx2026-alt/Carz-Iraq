import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import * as carsService from '@/services/cars.service';
import type { CarListFilters } from '@/services/cars.service';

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
  });
}
