import '@/i18n';
import '../global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/common/error-boundary';
import { GuestGateModal } from '@/components/auth/GuestGateModal';
import { Toaster } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useInitializeAuth } from '@/features/auth/useInitializeAuth';
import { useAppReady } from '@/hooks/useAppReady';
import { useLocaleSync } from '@/hooks/useLocaleSync';
import { useThemeSync } from '@/hooks/useThemeSync';
import { queryClient } from '@/lib/query/queryClient';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const isReady = useAppReady();
  const { isAuthenticated, appArea } = useAuth();

  useInitializeAuth();
  useThemeSync();
  useLocaleSync();

  useEffect(() => {
    if (isReady) void SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;

  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />

        {/* Auth group (login, register, forgot-password) */}
        <Stack.Screen name="(auth)" />

        {/* Customer group (available to both Guests and Authenticated Customers) */}
        <Stack.Protected guard={!isAuthenticated || appArea === 'customer'}>
          <Stack.Screen name="(customer)" />
        </Stack.Protected>

        {/* Dealer group (protected: only approved dealers and staff) */}
        <Stack.Protected guard={isAuthenticated && appArea === 'dealer'}>
          <Stack.Screen name="(dealer)" />
        </Stack.Protected>

        {/* Admin group (protected: only super admins) */}
        <Stack.Protected guard={isAuthenticated && appArea === 'admin'}>
          <Stack.Screen name="(admin)" />
        </Stack.Protected>

        <Stack.Screen name="+not-found" options={{ headerShown: true, title: 'Not found' }} />
      </Stack>
      <GuestGateModal />
      <Toaster />
    </>
  );
}


export default function RootLayout() {
  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
        </QueryClientProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}
