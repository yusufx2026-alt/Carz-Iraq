import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAppointmentStatistics } from '@/services/appointments.service';

export function useAppointmentStatistics() {
  return useQuery({
    queryKey: queryKeys.appointments.stats(),
    queryFn: getAppointmentStatistics,
    staleTime: 60 * 1000,
  });
}
