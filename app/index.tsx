import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { LoadingState } from '@/components/common/loading-state';
import { useAuth } from '@/features/auth/useAuth';
import { useOnboardingStore } from '@/stores/onboardingStore';

/**
 * Picks *which* protected group an authenticated user lands in. Unauthorized
 * access to a group is prevented independently by Stack.Protected in
 * app/_layout.tsx -- this screen only ever runs for someone who's allowed
 * to be wherever it sends them.
 */
export default function Index() {
  const { isLoading, isAuthenticated, appArea, isPasswordRecovery } = useAuth();
  const hasSeenWelcome = useOnboardingStore((state) => state.hasSeenWelcome);

  if (isLoading) {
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
  if (isPasswordRecovery) return <Redirect href="/(auth)/reset-password" />;

  if (!isAuthenticated) {
    if (!hasSeenWelcome) return <Redirect href="/(auth)/welcome" />;
    return <Redirect href="/(auth)/login" />;
  }

  if (appArea === 'admin') return <Redirect href="/(admin)/dashboard" />;
  if (appArea === 'dealer') return <Redirect href="/(dealer)/(tabs)/dashboard" />;
  return <Redirect href="/(customer)/(tabs)" />;
}
