import { supabase } from '@/lib/supabase';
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
  const { data, error } = await supabase
    .from('favorites')
    .select('car_id')
    .eq('profile_id', profileId)
    .eq('car_id', carId)
    .maybeSingle();

  if (error) throw toAppError(error);
  return !!data;
}

export async function addFavorite(profileId: string, carId: string): Promise<void> {
  const { error } = await supabase
    .from('favorites')
    .insert({ profile_id: profileId, car_id: carId });

  if (error) throw toAppError(error);
}

export async function removeFavorite(profileId: string, carId: string): Promise<void> {
  const { error } = await supabase
    .from('favorites')
    .delete()
    .eq('profile_id', profileId)
    .eq('car_id', carId);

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


