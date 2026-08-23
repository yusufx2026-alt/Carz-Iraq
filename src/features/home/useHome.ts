import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import * as carsService from '@/services/cars.service';
import * as homeService from '@/services/home.service';

const STALE_TIME = 5 * 60 * 1000;

export function usePromotions() {
  return useQuery({
    queryKey: queryKeys.home.promotions(),
    queryFn: homeService.listActivePromotions,
    staleTime: STALE_TIME,
  });
}

export function usePopularBrands() {
  return useQuery({
    queryKey: queryKeys.home.popularBrands(),
    queryFn: () => homeService.listPopularBrands(),
    staleTime: STALE_TIME,
  });
}

export function useFeaturedCars() {
  return useQuery({
    queryKey: queryKeys.home.featured(),
    queryFn: () => homeService.listFeaturedCars(),
    staleTime: STALE_TIME,
  });
}

export function useVipCars() {
  return useQuery({
    queryKey: queryKeys.home.vip(),
    queryFn: () => homeService.listVipCars(),
    staleTime: STALE_TIME,
  });
}

export function useBestCars() {
  return useQuery({
    queryKey: queryKeys.home.best(),
    queryFn: () => homeService.listBestCars(),
    staleTime: STALE_TIME,
  });
}

export function useNewArrivals() {
  return useQuery({
    queryKey: queryKeys.home.newArrivals(),
    queryFn: () => homeService.listNewArrivals(),
    staleTime: STALE_TIME,
  });
}

export function useNearbyShowrooms(governorate: string) {
  return useQuery({
    queryKey: queryKeys.home.nearbyShowrooms(governorate),
    queryFn: () => homeService.listNearbyShowrooms(governorate),
    staleTime: STALE_TIME,
  });
}

export function useRecommendedCars(governorate: string, recentBrandIds: string[]) {
  return useQuery({
    queryKey: queryKeys.home.recommended(governorate, recentBrandIds),
    queryFn: () => homeService.listRecommendedCars(governorate, recentBrandIds),
    staleTime: STALE_TIME,
  });
}

export function useRecentlyViewedCars(carIds: string[]) {
  return useQuery({
    queryKey: queryKeys.cars.byIds(carIds),
    queryFn: () => carsService.listCarsByIds(carIds),
    enabled: carIds.length > 0,
  });
}
