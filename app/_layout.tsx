import '@/i18n';
import '../global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/common/error-boundary';
import { OfflineBanner } from '@/components/common/offline-banner';
import { Toaster } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useInitializeAuth } from '@/features/auth/useInitializeAuth';
import { useAppReady } from '@/hooks/useAppReady';
import { useLocaleSync } from '@/hooks/useLocaleSync';
import { useThemeSync } from '@/hooks/useThemeSync';
import { queryClient } from '@/lib/query/queryClient';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { t } = useTranslation();
  const isReady = useAppReady();
  const { isAuthenticated, appArea, isPasswordRecovery } = useAuth();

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
      {/*
        Stack.Protected is expo-router's built-in guard: a screen inside a
        false-guarded group can't be navigated to, and if its guard flips to
        false while it's the active screen, expo-router redirects away on
        its own. This replaces per-layout manual <Redirect> checks (each
        group independently re-deriving "am I allowed here" from the same
        auth state), which is both redundant and, on web, prone to redirect
        loops when two independent redirects race each other.
        app/index.tsx still exists to pick *which* protected group an
        authenticated user lands in (Protected only knows true/false, not
        which of several valid groups to prefer).
      */}
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />

        <Stack.Protected guard={!isAuthenticated || isPasswordRecovery}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>

        <Stack.Protected guard={isAuthenticated && !isPasswordRecovery && appArea === 'customer'}>
          <Stack.Screen name="(customer)" />
        </Stack.Protected>

        <Stack.Protected guard={isAuthenticated && !isPasswordRecovery && appArea === 'dealer'}>
          <Stack.Screen name="(dealer)" />
        </Stack.Protected>

        <Stack.Protected guard={isAuthenticated && !isPasswordRecovery && appArea === 'admin'}>
          <Stack.Screen name="(admin)" />
        </Stack.Protected>

        <Stack.Screen
          name="+not-found"
          options={{ headerShown: true, title: t('notFound.title') }}
        />
      </Stack>
      <Toaster />
      <OfflineBanner />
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
