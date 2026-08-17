import type { Database } from './database.types';

export type Car = Database['public']['Tables']['cars']['Row'];
export type CarImage = Database['public']['Tables']['car_images']['Row'];
export type CarVideo = Database['public']['Tables']['car_videos']['Row'];
export type CarVariant = Database['public']['Tables']['car_variants']['Row'];
export type Brand = Database['public']['Tables']['brands']['Row'];
export type Model = Database['public']['Tables']['models']['Row'];
