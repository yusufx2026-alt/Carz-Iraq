import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getAppointmentAnalytics } from '@/services/analytics.service';

export function useAppointmentAnalytics(dateFrom: Date, dateTo: Date) {
  return useQuery({
    queryKey: queryKeys.analytics.appointments(dateFrom.toISOString(), dateTo.toISOString()),
    queryFn: () => getAppointmentAnalytics(dateFrom, dateTo),
    staleTime: 2 * 60 * 1000,
  });
}
