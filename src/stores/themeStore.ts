import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';

export type ThemePreference = 'light' | 'dark' | 'system';

/**
 * NativeWind's own useColorScheme() holds the *runtime* color scheme but
 * does not persist a manual override across app restarts on its own. This
 * store is the persisted source of truth for the user's choice; see
 * useThemeSync() (src/hooks/useThemeSync.ts) for the one place that pushes
 * it into NativeWind on startup and whenever it changes.
 */
interface ThemeState {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      preference: 'system',
      setPreference: (preference) => set({ preference }),
    }),
    {
      name: STORAGE_KEYS.theme,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
