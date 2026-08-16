import { useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import { getDealerAppointmentCounts } from '@/services/dealers.service';

export function useDealerAppointmentCounts(showroomIds: string[] | undefined) {
  return useQuery({
    queryKey: queryKeys.dealers.appointmentCounts(showroomIds ?? []),
    queryFn: () => getDealerAppointmentCounts(showroomIds!),
    enabled: showroomIds !== undefined,
  });
}
