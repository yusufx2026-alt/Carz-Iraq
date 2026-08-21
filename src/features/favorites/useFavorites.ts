import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as favoritesService from '@/services/favorites.service';
<<<<<<< HEAD
import { useGuestStore } from '@/stores/guestStore';
import type { CarWithMedia } from '@/types/car';

export function useMyFavorites(profileId: string | null) {
  const localFavoriteIds = useGuestStore((state) => state.localFavoriteIds);

  return useQuery<CarWithMedia[]>({
    queryKey: profileId
      ? queryKeys.favorites.list(profileId)
      : ['favorites', 'local', localFavoriteIds],
    queryFn: async () => {
      if (profileId) {
        return favoritesService.listMyFavorites(profileId);
      }
      // For guest visitors, retrieve full car objects for their locally saved IDs
      if (localFavoriteIds.length === 0) return [];
      return favoritesService.listLocalFavorites(localFavoriteIds);
    },
  });
}

export function useIsFavorite(profileId: string | null, carId: string) {
  const isLocalFav = useGuestStore((state) => state.isLocalFavorite(carId));

  return useQuery<boolean>({
    queryKey: profileId
      ? queryKeys.favorites.isFavorite(profileId, carId)
      : ['favorites', 'check', 'local', carId, isLocalFav],
    queryFn: () => {
      if (profileId) {
        return favoritesService.checkIsFavorite(profileId, carId);
      }
      return Promise.resolve(isLocalFav);
    },
    enabled: Boolean(carId),
  });
}

export function useToggleFavorite() {
  const toggleLocal = useGuestStore((state) => state.toggleLocalFavorite);

  return useMutation({
    mutationFn: async ({
      profileId,
      carId,
      currentlyFavorite,
    }: {
      profileId: string | null;
      carId: string;
      currentlyFavorite: boolean;
    }) => {
      if (profileId) {
        return favoritesService.toggleFavorite(profileId, carId, currentlyFavorite);
      }
      // Local guest store toggle
      const newFavState = toggleLocal(carId);
      return newFavState;
    },
    onSuccess: (_, { profileId, carId }) => {
      if (profileId) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.favorites.list(profileId) });
        void queryClient.invalidateQueries({
          queryKey: queryKeys.favorites.isFavorite(profileId, carId),
        });
      } else {
        void queryClient.invalidateQueries({ queryKey: ['favorites', 'local'] });
        void queryClient.invalidateQueries({ queryKey: ['favorites', 'check', 'local', carId] });
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.cars.all() });
=======

export function useFavoriteCars(profileId: string | null) {
  return useQuery({
    queryKey: queryKeys.favorites.all(),
    queryFn: () => favoritesService.listFavoriteCars(profileId as string),
    enabled: !!profileId,
  });
}

export function useIsFavorited(profileId: string | null, carId: string) {
  return useQuery({
    queryKey: queryKeys.favorites.isFavorited(carId),
    queryFn: () => favoritesService.isFavorited(profileId as string, carId),
    enabled: !!profileId,
  });
}

export function useAddFavorite() {
  return useMutation({
    mutationFn: (input: { profileId: string; carId: string }) =>
      favoritesService.addFavorite(input.profileId, input.carId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites.all() });
    },
  });
}

export function useRemoveFavorite() {
  return useMutation({
    mutationFn: (input: { profileId: string; carId: string }) =>
      favoritesService.removeFavorite(input.profileId, input.carId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites.all() });
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    },
  });
}
