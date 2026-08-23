import { Stack } from 'expo-router';
import { View } from 'react-native';

import { LoadingState } from '@/components/common/loading-state';
import { useAuth } from '@/features/auth/useAuth';
import { useMyDealerApplication } from '@/features/dealer/useDealerApplication';
import { useHeaderScreenOptions } from '@/hooks/useHeaderScreenOptions';

/**
 * Role gating (DEALER -> this whole group) lives in app/_layout.tsx's
 * Stack.Protected -- this layout adds a second gate on top: *approval*
 * status. `roleToAppArea()` alone would let a brand-new, still-PENDING
 * dealer straight into the real tabs with zero verification gating.
 *
 * app/index.tsx makes the same "am I fully approved" decision to pick the
 * *initial* route (/(dealer)/application vs /(dealer)/(tabs)/dashboard);
 * this is the defense-in-depth layer, exactly mirroring how the root
 * layout's own Stack.Protected complements app/index.tsx's redirect rather
 * than replacing it.
 */
export default function DealerLayout() {
  const { userId, isLoading: authLoading } = useAuth();
  const applicationQuery = useMyDealerApplication(userId);
  const headerScreenOptions = useHeaderScreenOptions();

  if (authLoading || applicationQuery.isPending) {
    return (
      <View className="flex-1 bg-background">
        <LoadingState />
      </View>
    );
  }

  const { dealer, showroom } = applicationQuery.data ?? { dealer: null, showroom: null };
  const hasFullAccess =
    dealer?.verification_status === 'APPROVED' && showroom?.status === 'APPROVED';

  return (
    <Stack screenOptions={{ headerShown: false, ...headerScreenOptions }}>
      <Stack.Protected guard={hasFullAccess}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="analytics" />
        <Stack.Screen name="car-requests" />
        <Stack.Screen name="cars" />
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
