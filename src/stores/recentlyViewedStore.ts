import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';

const MAX_ENTRIES = 20;

export interface RecentlyViewedEntry {
  carId: string;
  brandId: string;
  viewedAt: number;
}

interface RecentlyViewedState {
  /** Most recent first. Local/on-device only -- not synced to the profile, matching the confirmed local-only scope of every other Home personalization signal this phase. */
  entries: RecentlyViewedEntry[];
  recordView: (carId: string, brandId: string) => void;
  clear: () => void;
}

export const useRecentlyViewedStore = create<RecentlyViewedState>()(
  persist(
    (set) => ({
      entries: [],
      recordView: (carId, brandId) =>
        set((state) => ({
          entries: [
            { carId, brandId, viewedAt: Date.now() },
            ...state.entries.filter((entry) => entry.carId !== carId),
          ].slice(0, MAX_ENTRIES),
        })),
      clear: () => set({ entries: [] }),
    }),
    {
      name: STORAGE_KEYS.recentlyViewed,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
