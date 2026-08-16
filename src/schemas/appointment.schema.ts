import { z } from 'zod';

import { APPOINTMENT_TYPES } from '@/constants/statuses';

export const appointmentSchema = z.object({
  showroomId: z.string().uuid(),
  branchId: z.string().uuid().optional(),
  carId: z.string().uuid().optional(),
  appointmentType: z.enum(APPOINTMENT_TYPES),
  scheduledFor: z.coerce.date().refine((date) => date.getTime() > Date.now(), {
    message: 'Choose a future date and time.',
  }),
  notes: z.string().trim().max(500).optional().or(z.literal('')),
});
export type AppointmentInput = z.infer<typeof appointmentSchema>;
