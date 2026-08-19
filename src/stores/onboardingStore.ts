import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';

interface OnboardingState {
  hasSeenWelcome: boolean;
  setSeenWelcome: () => void;
}

/** Persisted so the Welcome screen (app/(auth)/welcome.tsx) shows once per install, not every cold start. */
export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      hasSeenWelcome: false,
      setSeenWelcome: () => set({ hasSeenWelcome: true }),
    }),
    {
      name: STORAGE_KEYS.onboarding,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
