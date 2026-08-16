import { z } from 'zod';

import { SUPPORTED_CURRENCIES } from '@/constants/currency';
import {
  BODY_TYPES,
  CONDITION_TYPES,
  DRIVETRAIN_TYPES,
  FUEL_TYPES,
  TRANSMISSION_TYPES,
} from '@/constants/statuses';

const currentYear = new Date().getFullYear();

export const carSchema = z.object({
  brandId: z.string().uuid('Select a brand.'),
  modelId: z.string().uuid('Select a model.'),
  variantId: z.string().uuid().optional(),
  title: z.string().trim().min(5, 'Enter a descriptive title.').max(150),
  description: z.string().trim().max(5000).optional().or(z.literal('')),
  condition: z.enum(CONDITION_TYPES),
  year: z.coerce
    .number()
    .int()
    .min(1980, 'Enter a valid year.')
    .max(currentYear + 1, `Year can't be later than ${currentYear + 1}.`),
  mileageKm: z.coerce.number().int().min(0, 'Mileage must be 0 or more.'),
  priceAmount: z.coerce.number().min(0, 'Price must be 0 or more.'),
  priceCurrency: z.enum(SUPPORTED_CURRENCIES),
  isPriceNegotiable: z.boolean().default(true),
  exteriorColor: z.string().trim().max(50).optional().or(z.literal('')),
  interiorColor: z.string().trim().max(50).optional().or(z.literal('')),
  vin: z.string().trim().max(32).optional().or(z.literal('')),
  fuelType: z.enum(FUEL_TYPES).optional(),
  transmission: z.enum(TRANSMISSION_TYPES).optional(),
  drivetrain: z.enum(DRIVETRAIN_TYPES).optional(),
  bodyType: z.enum(BODY_TYPES).optional(),
  featureIds: z.array(z.string().uuid()).default([]),
});
export type CarInput = z.infer<typeof carSchema>;
