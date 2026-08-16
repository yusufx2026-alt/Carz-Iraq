import type { Database } from './database.types';

export type Car = Database['public']['Tables']['cars']['Row'];
export type CarInsert = Database['public']['Tables']['cars']['Insert'];
export type CarUpdate = Database['public']['Tables']['cars']['Update'];

export type CarImage = Database['public']['Tables']['car_images']['Row'];
export type CarVideo = Database['public']['Tables']['car_videos']['Row'];

/** Shape returned by the car detail query (services/cars.service.ts), which joins in media and features. */
export interface CarWithMedia extends Car {
  images: CarImage[];
  videos: CarVideo[];
}
