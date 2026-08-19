import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';
import type { NotificationCategory } from '@/services/notifications.service';

export type ToggleableNotificationCategory = Exclude<NotificationCategory, 'all'>;

interface NotificationPreferencesState {
  disabledCategories: ToggleableNotificationCategory[];
  toggleCategory: (category: ToggleableNotificationCategory) => void;
}

/**
 * Which notification categories show in the "All" feed and count toward the
 * unread badge -- on-device only, per the confirmed scope decision (no push
 * infrastructure exists to opt into/out of; see Prompt 31's plan). Opening a
 * category's own tab in the Notification Center still shows it regardless
 * of this setting -- disabling a category mutes it from the main feed, it
 * doesn't delete access to it.
 */
export const useNotificationPreferencesStore = create<NotificationPreferencesState>()(
  persist(
    (set, get) => ({
      disabledCategories: [],
      toggleCategory: (category) => {
        const current = get().disabledCategories;
        set({
          disabledCategories: current.includes(category)
            ? current.filter((existing) => existing !== category)
            : [...current, category],
        });
      },
    }),
    {
      name: STORAGE_KEYS.notificationPreferences,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
