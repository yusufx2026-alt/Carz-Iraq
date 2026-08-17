import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAppointments, type AppointmentListParams } from '@/services/appointments.service';

export function useAppointments(params: AppointmentListParams) {
  return useQuery({
    queryKey: queryKeys.appointments.list(params),
    queryFn: () => getAppointments(params),
    placeholderData: keepPreviousData,
  });
}
