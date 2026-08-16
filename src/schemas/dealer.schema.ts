import { z } from 'zod';

export const dealerRegistrationSchema = z.object({
  businessName: z.string().trim().min(2, 'Enter your business name.').max(150),
  businessRegistrationNumber: z.string().trim().max(50).optional().or(z.literal('')),
  taxNumber: z.string().trim().max(50).optional().or(z.literal('')),
});
export type DealerRegistrationInput = z.infer<typeof dealerRegistrationSchema>;
