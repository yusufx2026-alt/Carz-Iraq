import type { Car } from './car';
import type { Database } from './database.types';

export type CarRequest = Database['public']['Tables']['car_requests']['Row'];
export type CarRequestInsert = Database['public']['Tables']['car_requests']['Insert'];

export type CarRequestMatch = Database['public']['Tables']['car_request_matches']['Row'];

export type CarRequestResponse = Database['public']['Tables']['car_request_responses']['Row'];

/** A request row with its brand/model display name resolved -- the shape every list screen renders. */
export interface CarRequestSummary extends CarRequest {
  brand_name: string;
  model_name: string;
}

/** The request-detail shape: adds every dealer response, each joined with the vehicle it offers and the responding showroom's name. */
export interface CarRequestWithDetails extends CarRequestSummary {
  responses: CarRequestResponseWithVehicle[];
}

export interface CarRequestResponseWithVehicle extends CarRequestResponse {
  vehicle: Car;
  showroom_name: string;
}
