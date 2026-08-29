import { z } from 'zod';

export const dealerRegistrationSchema = z.object({
  businessName: z.string().trim().min(2, 'Enter your business name.').max(150),
});
export type DealerRegistrationInput = z.infer<typeof dealerRegistrationSchema>;
