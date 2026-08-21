import { useEffect, useState } from 'react';

import { useAuthStore } from '@/stores/authStore';
import { useLocaleStore } from '@/stores/localeStore';
import { useOnboardingStore } from '@/stores/onboardingStore';
import { useThemeStore } from '@/stores/themeStore';

function storesHaveHydrated() {
  return (
    useLocaleStore.persist.hasHydrated() &&
    useThemeStore.persist.hasHydrated() &&
    useOnboardingStore.persist.hasHydrated()
  );
}

/** True once auth has checked for an existing session and the persisted locale/theme stores have loaded from disk -- the root layout keeps the splash screen up until this is true. */
export function useAppReady(): boolean {
  const isAuthInitialized = useAuthStore((state) => state.isInitialized);
  const [storesHydrated, setStoresHydrated] = useState(storesHaveHydrated);

  useEffect(() => {
    if (storesHydrated) return;

    const checkHydration = () => {
      if (storesHaveHydrated()) setStoresHydrated(true);
    };
    const unsubLocale = useLocaleStore.persist.onFinishHydration(checkHydration);
    const unsubTheme = useThemeStore.persist.onFinishHydration(checkHydration);
    const unsubOnboarding = useOnboardingStore.persist.onFinishHydration(checkHydration);
    checkHydration();

    return () => {
      unsubLocale();
      unsubTheme();
      unsubOnboarding();
    };
  }, [storesHydrated]);

  return isAuthInitialized && storesHydrated;
}
