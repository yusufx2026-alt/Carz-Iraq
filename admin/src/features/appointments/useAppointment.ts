import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAppointment } from '@/services/appointments.service';

export function useAppointment(appointmentId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.appointments.detail(appointmentId ?? ''),
    queryFn: () => getAppointment(appointmentId!),
    enabled: !!appointmentId,
  });
}
