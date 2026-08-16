import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';
import { DEFAULT_LANGUAGE, type LanguageCode } from '@/constants/languages';
import { i18n } from '@/i18n';
import { syncRtlDirection } from '@/i18n/rtl';

interface LocaleState {
  language: LanguageCode;
  setLanguage: (language: LanguageCode) => Promise<void>;
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set, get) => ({
      language: DEFAULT_LANGUAGE,
      setLanguage: async (language) => {
        if (language === get().language) return;

        await i18n.changeLanguage(language);
        set({ language });
        await syncRtlDirection(language);
      },
    }),
    {
      name: STORAGE_KEYS.locale,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
