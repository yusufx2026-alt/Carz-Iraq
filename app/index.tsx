import { Redirect } from 'expo-router';
import { View } from 'react-native';

import { LoadingState } from '@/components/common/loading-state';
import { useAuth } from '@/features/auth/useAuth';

/**
 * Picks *which* protected group an authenticated user lands in. Unauthorized
 * access to a group is prevented independently by Stack.Protected in
 * app/_layout.tsx -- this screen only ever runs for someone who's allowed
 * to be wherever it sends them.
 */
export default function Index() {
  const { isLoading, isAuthenticated, appArea } = useAuth();

  if (isLoading) {
    return (
      <View className="flex-1 bg-background">
        <LoadingState />
      </View>
    );
  }

  // Unauthenticated visitors enter Customer App in Guest Mode freely
  if (!isAuthenticated) return <Redirect href="/(customer)/(tabs)" />;

  if (appArea === 'admin') return <Redirect href="/(admin)/dashboard" />;
  if (appArea === 'dealer') return <Redirect href="/(dealer)/(tabs)/dashboard" />;
  return <Redirect href="/(customer)/(tabs)" />;
}

