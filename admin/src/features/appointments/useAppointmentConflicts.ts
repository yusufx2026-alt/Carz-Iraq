import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAppointmentConflicts } from '@/services/appointments.service';
import type { Appointment } from '@/types/appointment';

export function useAppointmentConflicts(appointment: Appointment | undefined) {
  return useQuery({
    queryKey: queryKeys.appointments.conflicts(appointment?.id ?? ''),
    queryFn: () => getAppointmentConflicts(appointment!),
    enabled: !!appointment,
  });
}
