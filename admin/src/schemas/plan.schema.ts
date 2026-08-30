import { z } from 'zod';

const CODE_RE = /^[A-Z0-9_]+$/;
const NUMERIC_RE = /^\d+(\.\d+)?$/;
const INT_RE = /^\d+$/;

/** Blank means "unlimited" (a null limit column) -- see subscription_plans.max_active_listings' own column comment. Kept as a plain string (like every other RHF-registered field here) so react-hook-form's uncontrolled <input> never has to round-trip through `null`; the number|null conversion happens once in PlanFormPage's onSubmit. */
const optionalLimitString = z
  .string()
  .trim()
  .refine((value) => value === '' || INT_RE.test(value), {
    message: 'Enter a whole number, or leave blank for unlimited.',
  });

export const planSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, 'Plan code is required.')
    .max(40)
    .regex(CODE_RE, 'Use uppercase letters, numbers, and underscores only.'),
  name: z.string().trim().min(1, 'Plan name is required.').max(100),
  description: z.string().trim().max(500).optional(),
  priceAmount: z
    .string()
    .trim()
    .min(1, 'Price is required.')
    .regex(NUMERIC_RE, 'Enter a valid price.'),
  priceCurrency: z.enum(['IQD', 'USD']),
  billingInterval: z.enum(['MONTHLY', 'YEARLY']),
  maxActiveListings: optionalLimitString,
  maxBranches: optionalLimitString,
  maxStaff: optionalLimitString,
  isActive: z.boolean(),
});

export type PlanFormInput = z.infer<typeof planSchema>;
