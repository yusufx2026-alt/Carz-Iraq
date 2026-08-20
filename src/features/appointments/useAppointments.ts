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

export function useDealerAppointmentDetail(appointmentId: string) {
  return useQuery({
    queryKey: queryKeys.appointments.dealerDetail(appointmentId),
    queryFn: () => appointmentsService.getAppointmentForDealer(appointmentId),
  });
}

export function useShowroomAppointments(showroomIds: string[]) {
  return useQuery({
    queryKey: queryKeys.appointments.showroomList(showroomIds),
    queryFn: () => appointmentsService.listShowroomAppointments(showroomIds),
    enabled: showroomIds.length > 0,
  });
}

export function useUpcomingShowroomAppointments(showroomIds: string[]) {
  return useQuery({
    queryKey: queryKeys.appointments.showroomUpcoming(showroomIds),
    queryFn: () => appointmentsService.listUpcomingShowroomAppointments(showroomIds),
    enabled: showroomIds.length > 0,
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

function invalidateAppointments() {
  void queryClient.invalidateQueries({ queryKey: queryKeys.appointments.all() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.dealerHome.all() });
}

export function useConfirmAppointment(appointmentId: string) {
  return useMutation({
    mutationFn: (dealerId: string) =>
      appointmentsService.confirmAppointment(appointmentId, dealerId),
    onSuccess: invalidateAppointments,
  });
}

export function useDeclineAppointment(appointmentId: string) {
  return useMutation({
    mutationFn: ({ dealerId, note }: { dealerId: string; note?: string }) =>
      appointmentsService.declineAppointment(appointmentId, dealerId, note),
    onSuccess: invalidateAppointments,
  });
}

export function useDealerCancelAppointment(appointmentId: string) {
  return useMutation({
    mutationFn: ({ dealerId, reason }: { dealerId: string; reason: string }) =>
      appointmentsService.dealerCancelAppointment(appointmentId, dealerId, reason),
    onSuccess: invalidateAppointments,
  });
}

export function useCompleteAppointment(appointmentId: string) {
  return useMutation({
    mutationFn: (dealerId: string) =>
      appointmentsService.completeAppointment(appointmentId, dealerId),
    onSuccess: invalidateAppointments,
  });
}

export function useMarkAppointmentNoShow(appointmentId: string) {
  return useMutation({
    mutationFn: (dealerId: string) =>
      appointmentsService.markAppointmentNoShow(appointmentId, dealerId),
    onSuccess: invalidateAppointments,
  });
}
