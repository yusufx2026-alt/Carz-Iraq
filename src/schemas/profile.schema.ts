import { z } from 'zod';

import { SUPPORTED_CURRENCIES } from '@/constants/currency';
import { SUPPORTED_LANGUAGES } from '@/constants/languages';

/** Loosely validates Iraqi mobile numbers (07XXXXXXXXX or +9647XXXXXXXXX), 10-11 digits after the prefix. */
const iraqiPhone = z
  .string()
  .trim()
  .regex(/^(\+964|0)7\d{9}$/, 'Enter a valid Iraqi phone number, e.g. 07XXXXXXXXX.');

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(100),
  phone: iraqiPhone.optional().or(z.literal('')),
  preferredLocale: z.enum(SUPPORTED_LANGUAGES),
  preferredCurrency: z.enum(SUPPORTED_CURRENCIES),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export { iraqiPhone };
