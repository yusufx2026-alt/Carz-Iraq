import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';
import { supabase } from '@/lib/supabase';

interface GuestState {
  localFavoriteIds: string[];
  recentlyViewedIds: string[];
  searchHistory: string[];
  isBannerDismissed: boolean;

  // Actions
  toggleLocalFavorite: (carId: string) => boolean;
  isLocalFavorite: (carId: string) => boolean;
  addRecentlyViewed: (carId: string) => void;
  addSearchHistory: (query: string) => void;
  removeSearchHistory: (query: string) => void;
  clearSearchHistory: () => void;
  dismissBanner: () => void;
  clearGuestData: () => void;
  syncGuestDataToCustomer: (customerId: string) => Promise<{ syncedCount: number }>;
}

export const useGuestStore = create<GuestState>()(
  persist(
    (set, get) => ({
      localFavoriteIds: [],
      recentlyViewedIds: [],
      searchHistory: [],
      isBannerDismissed: false,

      toggleLocalFavorite: (carId: string) => {
        const current = get().localFavoriteIds;
        const exists = current.includes(carId);
        let updated: string[];

        if (exists) {
          updated = current.filter((id) => id !== carId);
        } else {
          updated = [carId, ...current];
        }

        set({ localFavoriteIds: updated });
        return !exists;
      },

      isLocalFavorite: (carId: string) => {
        return get().localFavoriteIds.includes(carId);
      },

      addRecentlyViewed: (carId: string) => {
        const current = get().recentlyViewedIds;
        // Keep unique, max 20 most recent
        const filtered = current.filter((id) => id !== carId);
        set({ recentlyViewedIds: [carId, ...filtered].slice(0, 20) });
      },

      addSearchHistory: (query: string) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        const current = get().searchHistory;
        const filtered = current.filter((q) => q.toLowerCase() !== trimmed.toLowerCase());
        set({ searchHistory: [trimmed, ...filtered].slice(0, 15) });
      },

      removeSearchHistory: (query: string) => {
        set({ searchHistory: get().searchHistory.filter((q) => q !== query) });
      },

      clearSearchHistory: () => {
        set({ searchHistory: [] });
      },

      dismissBanner: () => {
        set({ isBannerDismissed: true });
      },

      clearGuestData: () => {
        set({
          localFavoriteIds: [],
          recentlyViewedIds: [],
          searchHistory: [],
        });
      },

      syncGuestDataToCustomer: async (customerId: string) => {
        const localFavorites = get().localFavoriteIds;
        if (!localFavorites.length || !customerId) {
          return { syncedCount: 0 };
        }

        try {
          // 1. Fetch existing server favorites for this customer
          const { data: existing, error: fetchErr } = await supabase
            .from('favorites')
            .select('car_id')
            .eq('profile_id', customerId);

          if (fetchErr) throw fetchErr;

          const existingSet = new Set((existing ?? []).map((row) => row.car_id));
          const newCarIds = localFavorites.filter((id) => !existingSet.has(id));

          if (newCarIds.length > 0) {
            const rowsToInsert = newCarIds.map((carId) => ({
              profile_id: customerId,
              car_id: carId,
            }));

            const { error: insertErr } = await supabase
              .from('favorites')
              .insert(rowsToInsert);

            if (insertErr) throw insertErr;
          }

          // 2. Clear local favorites since they are safely synced
          set({ localFavoriteIds: [] });
          return { syncedCount: newCarIds.length };
        } catch (error) {
          console.warn('[GuestStore] Failed to sync guest favorites to customer account:', error);
          return { syncedCount: 0 };
        }
      },
    }),
    {
      name: STORAGE_KEYS.guest,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
