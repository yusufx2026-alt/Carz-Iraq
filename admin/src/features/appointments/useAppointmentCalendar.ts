import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAppointmentCalendar } from '@/services/appointments.service';

export function useAppointmentCalendar(monthStartIso: string, monthEndIso: string) {
  return useQuery({
    queryKey: queryKeys.appointments.calendar(monthStartIso),
    queryFn: () => getAppointmentCalendar(monthStartIso, monthEndIso),
    placeholderData: keepPreviousData,
  });
}
