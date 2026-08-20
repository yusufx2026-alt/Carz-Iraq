import { z } from 'zod';

import { IRAQ_GOVERNORATES } from '@/constants/app';

const slug = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Slug must be at least 3 characters.')
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers, and hyphens only.');

export const showroomSchema = z.object({
  name: z.string().trim().min(2, 'Enter a showroom name.').max(150),
  slug,
  description: z.string().trim().max(2000).optional().or(z.literal('')),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  whatsappNumber: z.string().trim().max(20).optional().or(z.literal('')),
  email: z.string().trim().email('Enter a valid email address.').optional().or(z.literal('')),
});
export type ShowroomInput = z.infer<typeof showroomSchema>;

/**
 * isPrimary has no .default() -- a default here would diverge the schema's
 * input/output types and break useForm<ShowroomBranchInput>()'s single-
 * generic zodResolver typing (see car.schema.ts's own comment on this exact
 * class of bug). Callers that never expose the field supply
 * .omit({ isPrimary: true }) instead (see application/index.tsx); callers
 * that do (the Branches screens, Prompt 32 Phase H) supply the default via
 * useForm's own defaultValues.
 */
export const showroomBranchSchema = z.object({
  name: z.string().trim().min(2, 'Enter a branch name.').max(150),
  governorate: z.enum(IRAQ_GOVERNORATES),
  addressLine: z.string().trim().min(5, 'Enter a street address.').max(300),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  isPrimary: z.boolean(),
});
export type ShowroomBranchInput = z.infer<typeof showroomBranchSchema>;
