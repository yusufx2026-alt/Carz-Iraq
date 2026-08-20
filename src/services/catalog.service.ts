import { supabase } from '@/lib/supabase';
import { toAppError } from '@/utils/errors';

export async function listBrands() {
  const { data, error } = await supabase
    .from('brands')
    .select('*')
    .eq('is_active', true)
    .order('name');
  if (error) throw toAppError(error);
  return data;
}

export async function listModels(brandId: string) {
  const { data, error } = await supabase
    .from('models')
    .select('*')
    .eq('brand_id', brandId)
    .eq('is_active', true)
    .order('name');
  if (error) throw toAppError(error);
  return data;
}

/** car_features is public-read reference data (RLS §6) -- the Add/Edit Vehicle wizard's Features step. */
export async function listFeatures() {
  const { data, error } = await supabase.from('car_features').select('*').order('name_en');
  if (error) throw toAppError(error);
  return data;
}
