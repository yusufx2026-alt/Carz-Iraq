import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';

interface OnboardingState {
  hasSeenWelcome: boolean;
  setSeenWelcome: () => void;
  resetOnboarding: () => void;
}

/** Persisted so the Onboarding flow shows once per install, not every cold start. */
export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      hasSeenWelcome: false,
      setSeenWelcome: () => set({ hasSeenWelcome: true }),
      resetOnboarding: () => set({ hasSeenWelcome: false }),
    }),
    {
      name: STORAGE_KEYS.onboarding,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
