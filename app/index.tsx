import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { LoadingState } from '@/components/common/loading-state';
import { useAuth } from '@/features/auth/useAuth';
import { useMyDealerApplication } from '@/features/dealer/useDealerApplication';
import { useOnboardingStore } from '@/stores/onboardingStore';

/**
 * Picks *which* protected group an authenticated user lands in. Unauthorized
 * access to a group is prevented independently by Stack.Protected in
 * app/_layout.tsx -- this screen only ever runs for someone who's allowed
 * to be wherever it sends them.
 */
export default function Index() {
  const { isLoading, isAuthenticated, role, appArea, isPasswordRecovery, userId } = useAuth();
  const hasSeenWelcome = useOnboardingStore((state) => state.hasSeenWelcome);
  // Only fetched for a DEALER_OWNER -- a DEALER_STAFF profile never owns a
  // `dealers` row (see (dealer)/_layout.tsx's own comment) and always goes
  // straight to the tabs.
  const isDealerOwner = appArea === 'dealer' && role === 'DEALER_OWNER';
  const applicationQuery = useMyDealerApplication(isDealerOwner ? userId : null);

  // applicationQuery.isPending would stay true forever for every other
  // role/area, since a disabled useQuery never leaves the "pending" status
  // -- only factor it into the loading gate when it's actually the query
  // that's relevant to this session.
  if (isLoading || (isDealerOwner && applicationQuery.isPending)) {
    return (
      <View className="flex-1 bg-background">
        <LoadingState />
      </View>
    );
  }

<<<<<<< HEAD
  // Unauthenticated visitors enter Customer App in Guest Mode freely
  if (!isAuthenticated) return <Redirect href="/(customer)/(tabs)" />;
=======
  // Takes priority over both branches below: a recovery deep link can land
  // here (e.g. after Metro/Expo Router's own initial-route resolution) while
  // already "authenticated" by the recovery session -- send it back to
  // finish setting a password rather than either the welcome/login screen
  // or a role dashboard.
  if (isPasswordRecovery) return <Redirect href="/(auth)/reset-password" />;

  if (!isAuthenticated) {
    if (!hasSeenWelcome) return <Redirect href="/(auth)/welcome" />;
    return <Redirect href="/(auth)/login" />;
  }
>>>>>>> 91d22c48b154b0f9280e8dedeaa983ed2e1d57eb

  if (appArea === 'admin') return <Redirect href="/(admin)/dashboard" />;
  if (appArea === 'dealer') {
    if (role === 'DEALER_STAFF') return <Redirect href="/(dealer)/(tabs)/dashboard" />;
    const { dealer, showroom } = applicationQuery.data ?? { dealer: null, showroom: null };
    const isFullyApproved =
      dealer?.verification_status === 'APPROVED' && showroom?.status === 'APPROVED';
    return (
      <Redirect href={isFullyApproved ? '/(dealer)/(tabs)/dashboard' : '/(dealer)/application'} />
    );
  }
  return <Redirect href="/(customer)/(tabs)" />;
}

