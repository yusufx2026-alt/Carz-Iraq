import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  approveVehicle,
  archiveVehicle,
  bulkApproveVehicles,
  bulkRejectVehicles,
  rejectVehicle,
  restoreVehicle,
  suspendVehicle,
} from '@/services/vehicles.service';

/**
 * Grouped rather than one hook per action (same call as
 * useDealerVerificationMutations) because all seven share the exact same
 * invalidation and are always used together on the same list/detail page --
 * each is still its own real useMutation(), called unconditionally here.
 */
export function useVehicleModerationMutations() {
  const queryClient = useQueryClient();

  const invalidate = () =>
    void queryClient.invalidateQueries({ queryKey: queryKeys.vehicles.all() });

  const approve = useMutation({ mutationFn: approveVehicle, onSuccess: invalidate });
  const reject = useMutation({
    mutationFn: ({ carId, reason }: { carId: string; reason: string }) =>
      rejectVehicle(carId, reason),
    onSuccess: invalidate,
  });
  const suspend = useMutation({
    mutationFn: ({ carId, reason }: { carId: string; reason: string }) =>
      suspendVehicle(carId, reason),
    onSuccess: invalidate,
  });
  const restore = useMutation({ mutationFn: restoreVehicle, onSuccess: invalidate });
  const archive = useMutation({ mutationFn: archiveVehicle, onSuccess: invalidate });
  const bulkApprove = useMutation({ mutationFn: bulkApproveVehicles, onSuccess: invalidate });
  const bulkReject = useMutation({
    mutationFn: ({ carIds, reason }: { carIds: string[]; reason: string }) =>
      bulkRejectVehicles(carIds, reason),
    onSuccess: invalidate,
  });

  return { approve, reject, suspend, restore, archive, bulkApprove, bulkReject };
}
