import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAppointmentActivity } from '@/services/appointments.service';

export function useAppointmentActivity(appointmentId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.appointments.activity(appointmentId ?? ''),
    queryFn: () => getAppointmentActivity(appointmentId!),
    enabled: !!appointmentId,
  });
}
