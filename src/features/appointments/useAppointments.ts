import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as appointmentsService from '@/services/appointments.service';
import type { AppointmentInsert } from '@/types/appointment';
import type { AppointmentTypeEnum } from '@/types/database.types';

export function useMyAppointments(customerId: string | null) {
  return useQuery({
    queryKey: queryKeys.appointments.myList(customerId ?? ''),
    queryFn: () => appointmentsService.listCustomerAppointments(customerId as string),
    enabled: !!customerId,
  });
}

export function useAppointmentDetail(appointmentId: string) {
  return useQuery({
    queryKey: queryKeys.appointments.detail(appointmentId),
    queryFn: () => appointmentsService.getAppointmentById(appointmentId),
  });
}

export function useAppointmentBookingWindowDays() {
  return useQuery({
    queryKey: queryKeys.appointments.bookingWindow(),
    queryFn: () => appointmentsService.getAppointmentBookingWindowDays(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useAppointmentAvailability(
  branchId: string | undefined,
  date: string | null,
  appointmentType: AppointmentTypeEnum,
) {
  return useQuery({
    queryKey: queryKeys.appointments.availability(branchId ?? '', date ?? '', appointmentType),
    queryFn: () =>
      appointmentsService.getAppointmentAvailability(
        branchId as string,
        date as string,
        appointmentType,
      ),
    enabled: !!branchId && !!date,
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

export function useCancelAppointment(appointmentId: string) {
  return useMutation({
    mutationFn: (reason: string) => appointmentsService.cancelAppointment(appointmentId, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    },
  });
}

export function useRequestAppointmentReschedule(appointmentId: string) {
  return useMutation({
    mutationFn: (newScheduledFor: string) =>
      appointmentsService.requestAppointmentReschedule(appointmentId, newScheduledFor),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    },
  });
}

export function useUpdatePendingAppointmentTime(appointmentId: string) {
  return useMutation({
    mutationFn: (newScheduledFor: string) =>
      appointmentsService.updatePendingAppointmentTime(appointmentId, newScheduledFor),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
    },
  });
}
