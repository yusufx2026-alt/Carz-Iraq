import { useMutation, useQueryClient } from '@tanstack/react-query';

import { queryKeys } from '@/lib/queryKeys';
import {
  approveVehicle,
  archiveVehicle,
  rejectVehicle,
  restoreVehicle,
  setVehicleBest,
  setVehicleVip,
  suspendVehicle,
} from '@/services/vehicles.service';

/**
 * Grouped rather than one hook per action (same call as
 * useDealerVerificationMutations) because all five share the exact same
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
  const setVip = useMutation({
    mutationFn: ({ carId, isVip }: { carId: string; isVip: boolean }) => setVehicleVip(carId, isVip),
    onSuccess: invalidate,
  });
  const setBest = useMutation({
    mutationFn: ({ carId, isBest }: { carId: string; isBest: boolean }) =>
      setVehicleBest(carId, isBest),
    onSuccess: invalidate,
  });

  return { approve, reject, suspend, restore, archive, setVip, setBest };
}
