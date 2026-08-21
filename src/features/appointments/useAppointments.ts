import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as appointmentsService from '@/services/appointments.service';
import type { AppointmentInsert } from '@/types/appointment';

export function useCustomerAppointments(customerId: string | null) {
  return useQuery({
    queryKey: customerId
      ? queryKeys.appointments.customer(customerId)
      : queryKeys.appointments.all(),
    queryFn: () =>
      customerId
        ? appointmentsService.listCustomerAppointments(customerId)
        : Promise.resolve([]),
    enabled: !!customerId,
  });
}

export function useShowroomAppointments(showroomId: string | null) {
  return useQuery({
    queryKey: showroomId
      ? queryKeys.appointments.showroom(showroomId)
      : queryKeys.appointments.all(),
    queryFn: () =>
      showroomId
        ? appointmentsService.listShowroomAppointments(showroomId)
        : Promise.resolve([]),
    enabled: !!showroomId,
  });
}

export function useRequestAppointment() {
  return useMutation({
    mutationFn: (appointment: AppointmentInsert) =>
      appointmentsService.requestAppointment(appointment),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    },
  });
}

export function useConfirmAppointment() {
  return useMutation({
    mutationFn: (appointmentId: string) =>
      appointmentsService.confirmAppointment(appointmentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    },
  });
}

export function useRejectAppointment() {
  return useMutation({
    mutationFn: ({
      appointmentId,
      reason,
    }: {
      appointmentId: string;
      reason?: string;
    }) => appointmentsService.rejectAppointment(appointmentId, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    },
  });
}

export function useRescheduleAppointment() {
  return useMutation({
    mutationFn: ({
      appointmentId,
      newDateTime,
      notes,
    }: {
      appointmentId: string;
      newDateTime: string;
      notes?: string;
    }) => appointmentsService.rescheduleAppointment(appointmentId, newDateTime, notes),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    },
  });
}

export function useCompleteAppointment() {
  return useMutation({
    mutationFn: (appointmentId: string) =>
      appointmentsService.completeAppointment(appointmentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    },
  });
}

export function useCancelAppointment() {
  return useMutation({
    mutationFn: ({
      appointmentId,
      cancelledBy,
      reason,
    }: {
      appointmentId: string;
      cancelledBy: 'CUSTOMER' | 'DEALER';
      reason?: string;
    }) => appointmentsService.cancelAppointment(appointmentId, cancelledBy, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    },
  });
}
