import { supabase } from '@/lib/supabase';
import type { CarSummary } from '@/types/car';
import { AppError, toAppError } from '@/utils/errors';

import { listCarsByIds } from './cars.service';

const MAX_COMPARISON_ITEMS = 3;

/** One profile has exactly one active comparison set -- reused across visits like messages.service.ts's getOrCreateConversation(), not a list of saved comparisons (comparisons.name exists for a future "named comparisons" feature this app doesn't expose yet). */
async function getOrCreateComparison(profileId: string) {
  const { data: existing, error: existingError } = await supabase
    .from('comparisons')
    .select('*')
    .eq('profile_id', profileId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();
  if (existingError) throw toAppError(existingError);
  if (existing) return existing;

  const { data: created, error: createError } = await supabase
    .from('comparisons')
    .insert({ profile_id: profileId })
    .select('*')
    .single();
  if (createError) throw toAppError(createError);
  return created;
}

export async function listComparisonCars(profileId: string): Promise<CarSummary[]> {
  const comparison = await getOrCreateComparison(profileId);
  const { data, error } = await supabase
    .from('comparison_items')
    .select('car_id')
    .eq('comparison_id', comparison.id)
    .order('created_at', { ascending: true });
  if (error) throw toAppError(error);
  return listCarsByIds((data ?? []).map((row) => row.car_id));
}

export async function isInComparison(profileId: string, carId: string): Promise<boolean> {
  const comparison = await getOrCreateComparison(profileId);
  const { data, error } = await supabase
    .from('comparison_items')
    .select('car_id')
    .eq('comparison_id', comparison.id)
    .eq('car_id', carId)
    .maybeSingle();
  if (error) throw toAppError(error);
  return data != null;
}

/**
 * The 3-vehicle cap is enforced here, not in the database: no DB constraint
 * exists for it (matching this schema's existing pattern of advisory-only
 * limits), so this count-then-insert is the closest thing to a boundary --
 * the screen is expected to disable "Add to Compare" at 3 already, this is
 * the defensive backstop, not the primary UX.
 */
export async function addToComparison(profileId: string, carId: string): Promise<void> {
  const comparison = await getOrCreateComparison(profileId);

  const { count, error: countError } = await supabase
    .from('comparison_items')
    .select('*', { count: 'exact', head: true })
    .eq('comparison_id', comparison.id);
  if (countError) throw toAppError(countError);
  if ((count ?? 0) >= MAX_COMPARISON_ITEMS) {
    throw new AppError(
      'VALIDATION_ERROR',
      `You can compare up to ${MAX_COMPARISON_ITEMS} vehicles at a time.`,
    );
  }

  const { error } = await supabase
    .from('comparison_items')
    .insert({ comparison_id: comparison.id, car_id: carId });
  if (error) throw toAppError(error);
}

export async function removeFromComparison(profileId: string, carId: string): Promise<void> {
  const comparison = await getOrCreateComparison(profileId);
  const { error } = await supabase
    .from('comparison_items')
    .delete()
    .eq('comparison_id', comparison.id)
    .eq('car_id', carId);
  if (error) throw toAppError(error);
}

export async function clearComparison(profileId: string): Promise<void> {
  const comparison = await getOrCreateComparison(profileId);
  const { error } = await supabase
    .from('comparison_items')
    .delete()
    .eq('comparison_id', comparison.id);
  if (error) throw toAppError(error);
}
