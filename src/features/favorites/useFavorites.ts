import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as favoritesService from '@/services/favorites.service';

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
    },
  });
}
