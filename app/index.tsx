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
  const { isLoading, isAuthenticated, appArea, isPasswordRecovery, userId } = useAuth();
  const hasSeenWelcome = useOnboardingStore((state) => state.hasSeenWelcome);
  const isDealer = appArea === 'dealer';
  const applicationQuery = useMyDealerApplication(isDealer ? userId : null);

  // applicationQuery.isPending would stay true forever for every other
  // role/area, since a disabled useQuery never leaves the "pending" status
  // -- only factor it into the loading gate when it's actually the query
  // that's relevant to this session.
  if (isLoading || (isDealer && applicationQuery.isPending)) {
    return (
      <View className="flex-1 bg-background">
        <LoadingState />
      </View>
    );
  }

  // Takes priority over both branches below: a recovery deep link can land
  // here (e.g. after Metro/Expo Router's own initial-route resolution) while
  // already "authenticated" by the recovery session -- send it back to
  // finish setting a password rather than either the welcome/login screen
  // or a role dashboard.
  if (isPasswordRecovery) return <Redirect href={"/(auth)/reset-password" as any} />;

  if (!isAuthenticated) {
    if (!hasSeenWelcome) return <Redirect href={"/(onboarding)/welcome" as any} />;
    return <Redirect href={"/(onboarding)/auth-entry" as any} />;
  }

  if (appArea === 'admin') return <Redirect href={"/(admin)/dashboard" as any} />;
  if (appArea === 'dealer') {
    const { dealer, showroom } = applicationQuery.data ?? { dealer: null, showroom: null };
    const isFullyApproved =
      dealer && showroom && (__DEV__ || (dealer.verification_status === 'APPROVED' && showroom.status === 'APPROVED'));
    return (
      <Redirect href={isFullyApproved ? ("/(dealer)/(tabs)/dashboard" as any) : ("/(dealer)/application" as any)} />
    );
  }
  return <Redirect href={"/(customer)/(tabs)" as any} />;
}

