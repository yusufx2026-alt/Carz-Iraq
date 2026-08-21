import { Stack } from 'expo-router';
import { View } from 'react-native';

<<<<<<< HEAD
/**
 * Dealer Stack Layout: hosts the 5-tab dealer navigator as root `(tabs)`,
 * alongside modal sub-screens for Showroom, Branches, Staff, Appointments,
 * Subscription, Billing, Analytics, Notifications, and Vehicle CRUD.
 */
export default function DealerLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="cars/[id]" options={{ headerShown: true, title: '' }} />
      <Stack.Screen name="cars/create" options={{ headerShown: true, title: 'Add Vehicle' }} />
      <Stack.Screen name="car-requests/[id]" options={{ headerShown: true }} />
      <Stack.Screen name="showroom/index" options={{ headerShown: true }} />
      <Stack.Screen name="branches/index" options={{ headerShown: true }} />
      <Stack.Screen name="subscription/index" options={{ headerShown: true }} />
      <Stack.Screen name="billing/index" options={{ headerShown: true }} />
      <Stack.Screen name="analytics/index" options={{ headerShown: true }} />
      <Stack.Screen name="notifications" options={{ headerShown: true, presentation: 'modal' }} />
      <Stack.Screen name="settings/index" options={{ headerShown: true }} />
=======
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
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb
    </Stack>
  );
}
