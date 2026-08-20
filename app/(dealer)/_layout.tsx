import { Stack } from 'expo-router';
import { View } from 'react-native';

import { LoadingState } from '@/components/common/loading-state';
import { useAuth } from '@/features/auth/useAuth';
import { useMyDealerApplication } from '@/features/dealer/useDealerApplication';

/**
 * Role gating (DEALER_OWNER/DEALER_STAFF -> this whole group) lives in
 * app/_layout.tsx's Stack.Protected -- this layout adds a second gate on
 * top: *approval* status. `roleToAppArea()` alone would let a brand-new,
 * still-PENDING dealer straight into the real tabs with zero verification
 * gating, which was fine while every dealer screen was a placeholder but
 * not once they're real.
 *
 * A DEALER_STAFF profile never owns a `dealers` row (they're scoped via
 * `showroom_staff` instead, see dealerContext.service.ts's own
 * getMyShowroomIds()), and can only exist for an already-APPROVED showroom
 * in the first place (staff invites are only reachable from Phase H's
 * Staff screen, itself behind this same gate) -- so staff always pass
 * straight through here rather than being checked against an owner
 * application that will never exist for them.
 *
 * app/index.tsx makes the same "am I fully approved" decision to pick the
 * *initial* route (/(dealer)/application vs /(dealer)/(tabs)/dashboard);
 * this is the defense-in-depth layer, exactly mirroring how the root
 * layout's own Stack.Protected complements app/index.tsx's redirect rather
 * than replacing it.
 */
export default function DealerLayout() {
  const { role, userId, isLoading: authLoading } = useAuth();
  const isStaff = role === 'DEALER_STAFF';
  const applicationQuery = useMyDealerApplication(isStaff ? null : userId);

  if (authLoading || (!isStaff && applicationQuery.isPending)) {
    return (
      <View className="flex-1 bg-background">
        <LoadingState />
      </View>
    );
  }

  const { dealer, showroom } = applicationQuery.data ?? { dealer: null, showroom: null };
  const hasFullAccess =
    isStaff || (dealer?.verification_status === 'APPROVED' && showroom?.status === 'APPROVED');

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={hasFullAccess}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="analytics" />
        <Stack.Screen name="car-requests" />
        <Stack.Screen name="cars" />
        <Stack.Screen name="conversations" />
        <Stack.Screen name="notifications" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="showroom" />
      </Stack.Protected>
      <Stack.Protected guard={!hasFullAccess}>
        <Stack.Screen name="application" />
      </Stack.Protected>
    </Stack>
  );
}
