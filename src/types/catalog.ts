import type { Database } from './database.types';

export type Brand = Database['public']['Tables']['brands']['Row'];
export type Model = Database['public']['Tables']['models']['Row'];
export type CarVariant = Database['public']['Tables']['car_variants']['Row'];
export type CarFeature = Database['public']['Tables']['car_features']['Row'];
