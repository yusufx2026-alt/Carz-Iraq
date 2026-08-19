import type { Database } from './database.types';

export type Car = Database['public']['Tables']['cars']['Row'];
export type CarInsert = Database['public']['Tables']['cars']['Insert'];
export type CarUpdate = Database['public']['Tables']['cars']['Update'];

export type CarImage = Database['public']['Tables']['car_images']['Row'];
export type CarVideo = Database['public']['Tables']['car_videos']['Row'];
export type CarFeature = Database['public']['Tables']['car_features']['Row'];

/** Shape returned by the car detail query (services/cars.service.ts), which joins in media and features. */
export interface CarWithMedia extends Car {
  images: CarImage[];
  videos: CarVideo[];
}

/** Shape returned by every list query (services/cars.service.ts's attachCoverImages()) -- a car plus its single cover image resolved to a displayable URL, without fetching the full gallery a detail screen needs. */
export interface CarSummary extends Car {
  coverImageUrl: string | null;
}
