import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';

const MAX_TERMS = 10;

interface RecentSearchesState {
  /** Most recent first. Local/on-device only, matching every other search/browse personalization signal in this app. */
  terms: string[];
  recordSearch: (term: string) => void;
  clear: () => void;
}

export const useRecentSearchesStore = create<RecentSearchesState>()(
  persist(
    (set) => ({
      terms: [],
      recordSearch: (term) => {
        const trimmed = term.trim();
        if (!trimmed) return;
        set((state) => ({
          terms: [
            trimmed,
            ...state.terms.filter((t) => t.toLowerCase() !== trimmed.toLowerCase()),
          ].slice(0, MAX_TERMS),
        }));
      },
      clear: () => set({ terms: [] }),
    }),
    {
      name: STORAGE_KEYS.recentSearches,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
