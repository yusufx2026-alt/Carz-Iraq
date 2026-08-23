import '@/i18n';
import '../global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'nativewind';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBoundary } from '@/components/common/error-boundary';
import { OfflineBanner } from '@/components/common/offline-banner';
import { GuestGateModal } from '@/components/auth/GuestGateModal';
import { Toaster } from '@/components/ui/toast';
import { useAuth } from '@/features/auth/useAuth';
import { useInitializeAuth } from '@/features/auth/useInitializeAuth';
import { useAppReady } from '@/hooks/useAppReady';
import { useHeaderScreenOptions } from '@/hooks/useHeaderScreenOptions';
import { useLocaleSync } from '@/hooks/useLocaleSync';
import { useThemeColor } from '@/hooks/useThemeColor';
import { useThemeSync } from '@/hooks/useThemeSync';
import { queryClient } from '@/lib/query/queryClient';

void SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { t } = useTranslation();
  const isReady = useAppReady();
  const { isAuthenticated, appArea, isPasswordRecovery } = useAuth();
  const { colorScheme } = useColorScheme();
  const backgroundColor = useThemeColor('background');
  const headerScreenOptions = useHeaderScreenOptions();

  useInitializeAuth();
  useThemeSync();
  useLocaleSync();

  useEffect(() => {
    if (isReady) void SplashScreen.hideAsync();
  }, [isReady]);

  if (!isReady) return null;

  return (
    // The single safe-area boundary for the whole app -- only the top edge,
    // since bottom/left/right are handled per-screen by <Screen> (see
    // src/components/common/screen.tsx). Applying all edges here as well
    // would double the inset padding on every screen.
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor }}>
      <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerShown: false, ...headerScreenOptions }}>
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
      <GuestGateModal />
      <Toaster />
      <OfflineBanner />
    </SafeAreaView>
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
