import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as showroomsService from '@/services/showrooms.service';
import * as subscriptionsService from '@/services/subscriptions.service';
import type { StaffRoleEnum } from '@/types/database.types';

function invalidateStaff(showroomId: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.showroomStaff.list(showroomId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.dealerHome.all() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all() });
}

export function useShowroomStaff(showroomId: string) {
  return useQuery({
    queryKey: queryKeys.showroomStaff.list(showroomId),
    queryFn: () => showroomsService.listShowroomStaff(showroomId),
    enabled: !!showroomId,
  });
}

export function useFindProfileForInvite() {
  return useMutation({
    mutationFn: (email: string) => showroomsService.findProfileForStaffInvite(email),
  });
}

export function useInviteStaff(showroomId: string) {
  return useMutation({
    mutationFn: ({
      profileId,
      role,
      invitedBy,
    }: {
      profileId: string;
      role: StaffRoleEnum;
      invitedBy: string;
    }) => showroomsService.inviteStaff(showroomId, profileId, role, invitedBy),
    onSuccess: () => invalidateStaff(showroomId),
  });
}

export function useUpdateStaffRole(showroomId: string) {
  return useMutation({
    mutationFn: ({ staffId, role }: { staffId: string; role: StaffRoleEnum }) =>
      showroomsService.updateStaffRole(staffId, role),
    onSuccess: () => invalidateStaff(showroomId),
  });
}

export function useRemoveStaff(showroomId: string) {
  return useMutation({
    mutationFn: (staffId: string) => showroomsService.removeStaff(staffId),
    onSuccess: () => invalidateStaff(showroomId),
  });
}

/** A profile's own pending invitations across every showroom -- the customer-side "Pending Invitations" screen's own data source. */
export function useMyPendingStaffInvites(profileId: string | null) {
  return useQuery({
    queryKey: queryKeys.showroomStaff.myPendingInvites(profileId ?? ''),
    queryFn: () => showroomsService.listMyPendingStaffInvites(profileId as string),
    enabled: !!profileId,
  });
}

export function useAcceptStaffInvite() {
  return useMutation({
    mutationFn: ({ staffId, profileId }: { staffId: string; profileId: string }) =>
      subscriptionsService.acceptStaffInvite(staffId, profileId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.showroomStaff.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.profile.me() });
    },
  });
}

export function useDeclineStaffInvite() {
  return useMutation({
    mutationFn: (staffId: string) => subscriptionsService.declineStaffInvite(staffId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.showroomStaff.all() });
    },
  });
}
