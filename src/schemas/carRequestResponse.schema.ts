import { z } from 'zod';

export const carRequestResponseSchema = z.object({
  vehicleId: z.string().uuid('Select a vehicle to offer.'),
  message: z.string().trim().max(1000).optional().or(z.literal('')),
});
export type CarRequestResponseInput = z.infer<typeof carRequestResponseSchema>;
