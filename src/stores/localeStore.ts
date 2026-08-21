import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';
import {
  DEFAULT_LANGUAGE,
  LANGUAGE_META,
  type LanguageCode,
} from '@/constants/languages';
import { i18n } from '@/i18n';
import { syncRtlDirection } from '@/i18n/rtl';

export interface LocaleState {
  language: LanguageCode;
  isRtl: boolean;
  setLanguage: (language: LanguageCode) => Promise<void>;
}

export const useLocaleStore = create<LocaleState>()(
  persist(
    (set, get) => ({
      language: DEFAULT_LANGUAGE,
      isRtl: LANGUAGE_META[DEFAULT_LANGUAGE].dir === 'rtl',
      setLanguage: async (language) => {
        if (language === get().language) return;

        await i18n.changeLanguage(language);
        set({
          language,
          isRtl: LANGUAGE_META[language].dir === 'rtl',
        });
        await syncRtlDirection(language);
      },
    }),
    {
      name: STORAGE_KEYS.locale,
      storage: createJSONStorage(() => AsyncStorage),
      merge: (persistedState, currentState) => {
        const state = (persistedState as Partial<LocaleState>) ?? {};
        const language = state.language ?? currentState.language;
        return {
          ...currentState,
          ...state,
          language,
          isRtl: LANGUAGE_META[language]?.dir === 'rtl' ?? false,
        };
      },
    },
  ),
);

