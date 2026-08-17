import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  cancelAppointmentAsAdmin,
  completeAppointmentAsAdmin,
  confirmAppointmentAsAdmin,
  declineAppointmentAsAdmin,
  markAppointmentNoShow,
  rescheduleAppointmentAsAdmin,
} from '@/services/appointments.service';

/**
 * Grouped rather than one hook per action, same call as
 * useReportMutations/useVehicleModerationMutations -- every action here
 * shares the same invalidation and is used together on the appointment
 * detail page, each still its own real useMutation().
 */
export function useAppointmentMutations() {
  const queryClient = useQueryClient();

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });

  const confirm = useMutation({ mutationFn: confirmAppointmentAsAdmin, onSuccess: invalidate });
  const decline = useMutation({ mutationFn: declineAppointmentAsAdmin, onSuccess: invalidate });
  const complete = useMutation({ mutationFn: completeAppointmentAsAdmin, onSuccess: invalidate });
  const markNoShow = useMutation({ mutationFn: markAppointmentNoShow, onSuccess: invalidate });
  const cancel = useMutation({
    mutationFn: ({ appointmentId, reason }: { appointmentId: string; reason: string }) =>
      cancelAppointmentAsAdmin(appointmentId, reason),
    onSuccess: invalidate,
  });
  const reschedule = useMutation({
    mutationFn: ({
      appointmentId,
      scheduledFor,
    }: {
      appointmentId: string;
      scheduledFor: string;
    }) => rescheduleAppointmentAsAdmin(appointmentId, scheduledFor),
    onSuccess: invalidate,
  });

  return { confirm, decline, complete, markNoShow, cancel, reschedule };
}
