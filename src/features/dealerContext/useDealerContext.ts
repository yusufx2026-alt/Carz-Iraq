import { useQuery } from '@tanstack/react-query';

import { useAuth } from '@/features/auth/useAuth';
import { queryKeys } from '@/lib/query/keys';
import * as dealerContextService from '@/services/dealerContext.service';
import { useDealerContextStore } from '@/stores/dealerContextStore';

/** The signed-in dealer's own showroom ids -- every dealer-side screen scopes its data to these. */
export function useMyShowroomIds() {
  const { userId, role } = useAuth();

  return useQuery({
    queryKey: queryKeys.dealerContext.showroomIds(userId ?? ''),
    queryFn: () =>
      dealerContextService.getMyShowroomIds(
        userId as string,
        role as 'DEALER_OWNER' | 'DEALER_STAFF',
      ),
    enabled: !!userId && (role === 'DEALER_OWNER' || role === 'DEALER_STAFF'),
  });
}

/**
 * The one "which showroom am I acting as" a dealer-side screen should read
 * -- wraps useMyShowroomIds() with dealerContextStore's selection, falling
 * back to the first id when nothing's been explicitly picked yet (the
 * overwhelmingly common single-showroom case never needs the switcher at
 * all). Returns null only while showroom ids are still loading or the
 * caller genuinely has none.
 */
export function useActiveShowroomId(): {
  activeShowroomId: string | null;
  showroomIds: string[];
  isLoading: boolean;
} {
  const showroomIdsQuery = useMyShowroomIds();
  const selectedShowroomId = useDealerContextStore((state) => state.selectedShowroomId);

  const showroomIds = showroomIdsQuery.data ?? [];
  const activeShowroomId =
    selectedShowroomId && showroomIds.includes(selectedShowroomId)
      ? selectedShowroomId
      : (showroomIds[0] ?? null);

  return { activeShowroomId, showroomIds, isLoading: showroomIdsQuery.isPending };
}

/** Gates the Showroom/Branches/Staff edit UI -- see canManageShowroom()'s own comment for why this is narrower than "is a showroom member." */
export function useCanManageShowroom(showroomId: string | null) {
  const { userId, role } = useAuth();

  return useQuery({
    queryKey: queryKeys.dealerContext.canManage(userId ?? '', showroomId ?? ''),
    queryFn: () =>
      dealerContextService.canManageShowroom(
        userId as string,
        role as 'DEALER_OWNER' | 'DEALER_STAFF',
        showroomId as string,
      ),
    enabled: !!userId && !!showroomId && (role === 'DEALER_OWNER' || role === 'DEALER_STAFF'),
  });
}
