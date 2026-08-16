import { z } from 'zod';

import { REPORT_REASONS, REPORT_TARGET_TYPES } from '@/constants/statuses';

export const reportSchema = z.object({
  targetType: z.enum(REPORT_TARGET_TYPES),
  targetId: z.string().uuid(),
  reason: z.enum(REPORT_REASONS),
  details: z.string().trim().max(1000).optional().or(z.literal('')),
});
export type ReportInput = z.infer<typeof reportSchema>;
