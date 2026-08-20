import { useMutation, useQuery } from '@tanstack/react-query';

import { queryKeys } from '@/lib/query/keys';
import { queryClient } from '@/lib/query/queryClient';
import * as showroomsService from '@/services/showrooms.service';

export function useApprovedShowrooms() {
  return useQuery({
    queryKey: queryKeys.showrooms.list(),
    queryFn: showroomsService.listApprovedShowrooms,
    staleTime: 5 * 60 * 1000,
  });
}

export function useShowroomDetail(showroomId: string) {
  return useQuery({
    queryKey: queryKeys.showrooms.detail(showroomId),
    queryFn: () => showroomsService.getShowroomById(showroomId),
  });
}

export function useShowroomBranches(showroomId: string) {
  return useQuery({
    queryKey: queryKeys.showrooms.branches(showroomId),
    queryFn: () => showroomsService.listShowroomBranches(showroomId),
  });
}

/** The dealer-side ShowroomSwitcher's own display data -- see listShowroomsByIds()'s own comment. */
export function useShowroomsByIds(showroomIds: string[]) {
  return useQuery({
    queryKey: queryKeys.showroomsById.list(showroomIds),
    queryFn: () => showroomsService.listShowroomsByIds(showroomIds),
    enabled: showroomIds.length > 0,
  });
}

// ----------------------------------------------------------------------------
// Dealer-side showroom/branch management (Prompt 32 Phase H)
// ----------------------------------------------------------------------------

function invalidateShowroom(showroomId: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.showrooms.detail(showroomId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.showroomsById.list([showroomId]) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.dealerHome.all() });
}

export function useUpdateShowroom(showroomId: string) {
  return useMutation({
    mutationFn: (input: showroomsService.UpdateShowroomInput) =>
      showroomsService.updateShowroom(showroomId, input),
    onSuccess: () => invalidateShowroom(showroomId),
  });
}

export function useUploadShowroomLogo(showroomId: string) {
  return useMutation({
    mutationFn: (asset: { uri: string; mimeType?: string | null }) =>
      showroomsService.uploadShowroomLogo(showroomId, asset),
    onSuccess: () => invalidateShowroom(showroomId),
  });
}

export function useUploadShowroomCover(showroomId: string) {
  return useMutation({
    mutationFn: (asset: { uri: string; mimeType?: string | null }) =>
      showroomsService.uploadShowroomCover(showroomId, asset),
    onSuccess: () => invalidateShowroom(showroomId),
  });
}

export function useAllShowroomBranches(showroomId: string) {
  return useQuery({
    queryKey: queryKeys.showrooms.allBranches(showroomId),
    queryFn: () => showroomsService.listAllShowroomBranches(showroomId),
    enabled: !!showroomId,
  });
}

function invalidateBranches(showroomId: string) {
  void queryClient.invalidateQueries({ queryKey: queryKeys.showrooms.allBranches(showroomId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.showrooms.branches(showroomId) });
  void queryClient.invalidateQueries({ queryKey: queryKeys.dealerHome.all() });
  void queryClient.invalidateQueries({ queryKey: queryKeys.subscriptions.all() });
}

export function useCreateBranch() {
  return useMutation({
    mutationFn: (input: showroomsService.BranchInput) => showroomsService.createBranch(input),
    onSuccess: (branch) => invalidateBranches(branch.showroom_id),
  });
}

export function useUpdateBranch(branchId: string, showroomId: string) {
  return useMutation({
    mutationFn: (input: showroomsService.BranchUpdateInput) =>
      showroomsService.updateBranch(branchId, showroomId, input),
    onSuccess: () => invalidateBranches(showroomId),
  });
}

export function useSetBranchActive(showroomId: string) {
  return useMutation({
    mutationFn: ({ branchId, isActive }: { branchId: string; isActive: boolean }) =>
      showroomsService.setBranchActive(branchId, isActive),
    onSuccess: () => invalidateBranches(showroomId),
  });
}
