import { supabase } from '@/lib/supabase';
<<<<<<< HEAD
import type { CarWithMedia } from '@/types/car';
import { toAppError } from '@/utils/errors';

export async function listMyFavorites(profileId: string): Promise<CarWithMedia[]> {
  const { data, error } = await supabase
    .from('favorites')
    .select(`
      car_id,
      car:cars(
        *,
        images:car_images(*),
        videos:car_videos(*)
      )
    `)
    .eq('profile_id', profileId)
    .order('created_at', { ascending: false });

  if (error) throw toAppError(error);

  const cars = (data ?? [])
    .map((item: any) => item.car)
    .filter((car): car is CarWithMedia => car !== null);

  return cars;
}

export async function checkIsFavorite(profileId: string, carId: string): Promise<boolean> {
=======
import type { CarSummary } from '@/types/car';
import { toAppError } from '@/utils/errors';

import { listCarsByIds } from './cars.service';

export async function isFavorited(profileId: string, carId: string): Promise<boolean> {
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
  const { data, error } = await supabase
    .from('favorites')
    .select('car_id')
    .eq('profile_id', profileId)
    .eq('car_id', carId)
    .maybeSingle();
<<<<<<< HEAD

  if (error) throw toAppError(error);
  return !!data;
=======
  if (error) throw toAppError(error);
  return data != null;
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
}

export async function addFavorite(profileId: string, carId: string): Promise<void> {
  const { error } = await supabase
    .from('favorites')
    .insert({ profile_id: profileId, car_id: carId });
<<<<<<< HEAD

=======
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
  if (error) throw toAppError(error);
}

export async function removeFavorite(profileId: string, carId: string): Promise<void> {
  const { error } = await supabase
    .from('favorites')
    .delete()
    .eq('profile_id', profileId)
    .eq('car_id', carId);
<<<<<<< HEAD

  if (error) throw toAppError(error);
}

export async function toggleFavorite(
  profileId: string,
  carId: string,
  currentlyFavorite: boolean,
): Promise<boolean> {
  if (currentlyFavorite) {
    await removeFavorite(profileId, carId);
    return false;
  } else {
    await addFavorite(profileId, carId);
    return true;
  }
}

export async function listLocalFavorites(carIds: string[]): Promise<CarWithMedia[]> {
  if (!carIds || carIds.length === 0) return [];

  const { data, error } = await supabase
    .from('cars')
    .select(`
      *,
      images:car_images(*),
      videos:car_videos(*)
    `)
    .in('id', carIds);

  if (error) throw toAppError(error);
  return (data ?? []) as CarWithMedia[];
}


=======
  if (error) throw toAppError(error);
}

/**
 * cars_select RLS only lets a non-member read PUBLISHED/RESERVED/SOLD
 * (docs/DATABASE.md §6) -- a favorited car that's since moved to
 * SUSPENDED/ARCHIVED/DRAFT becomes unreadable through this join entirely,
 * not just unbadged. listCarsByIds() already tolerates a saved-id count
 * that doesn't match the resolvable-row count (missing ids are silently
 * dropped), so that data-layer gap doesn't need handling twice here.
 */
export async function listFavoriteCars(profileId: string): Promise<CarSummary[]> {
  const { data, error } = await supabase
    .from('favorites')
    .select('car_id')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: false });
  if (error) throw toAppError(error);

  return listCarsByIds((data ?? []).map((row) => row.car_id));
}
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
