import { z } from 'zod';

import { IRAQ_GOVERNORATES } from '@/constants/app';
import { SUPPORTED_CURRENCIES } from '@/constants/currency';
import { BODY_TYPES, CONDITION_TYPES, FUEL_TYPES, TRANSMISSION_TYPES } from '@/constants/statuses';

const currentYear = new Date().getFullYear();

/**
 * Numeric fields are plain z.number() (not z.coerce.number()) -- the form
 * converts each text input to a real number at the onChangeText boundary
 * (see requests/create.tsx), so the value RHF ever holds is already a
 * number. This keeps every field's input/output type identical, which is
 * what lets useForm<CarRequestInput>() work with a single generic instead
 * of z.input/z.output threading through zodResolver.
 */
export const carRequestSchema = z
  .object({
    brandId: z.string().uuid('Select a brand.'),
    modelId: z.string().uuid('Select a model.'),
    minYear: z.number().int().min(1980, 'Enter a valid year.').optional(),
    maxYear: z
      .number()
      .int()
      .max(currentYear + 1, `Year can't be later than ${currentYear + 1}.`)
      .optional(),
    minPrice: z.number().min(0, 'Price must be 0 or more.').optional(),
    maxPrice: z.number().min(0, 'Price must be 0 or more.').optional(),
    currency: z.enum(SUPPORTED_CURRENCIES),
    condition: z.enum(CONDITION_TYPES).optional(),
    bodyType: z.enum(BODY_TYPES).optional(),
    fuelType: z.enum(FUEL_TYPES).optional(),
    transmission: z.enum(TRANSMISSION_TYPES).optional(),
    exteriorColor: z.string().trim().max(50).optional().or(z.literal('')),
    minMileage: z.number().int().min(0, 'Mileage must be 0 or more.').optional(),
    maxMileage: z.number().int().min(0, 'Mileage must be 0 or more.').optional(),
    governorate: z.enum(IRAQ_GOVERNORATES).optional(),
    description: z.string().trim().max(1000).optional().or(z.literal('')),
  })
  .refine((data) => data.minYear == null || data.maxYear == null || data.minYear <= data.maxYear, {
    message: 'Minimum year must not be later than maximum year.',
    path: ['maxYear'],
  })
  .refine(
    (data) => data.minPrice == null || data.maxPrice == null || data.minPrice <= data.maxPrice,
    { message: 'Minimum price must not be more than maximum price.', path: ['maxPrice'] },
  )
  .refine(
    (data) =>
      data.minMileage == null || data.maxMileage == null || data.minMileage <= data.maxMileage,
    { message: 'Minimum mileage must not be more than maximum mileage.', path: ['maxMileage'] },
  );
export type CarRequestInput = z.infer<typeof carRequestSchema>;
