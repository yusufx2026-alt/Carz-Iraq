import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { STORAGE_KEYS } from '@/constants/app';
import type { IraqGovernorate } from '@/constants/app';

interface LocationState {
  /** Manual, on-device only -- no GPS/geolocation dependency (Prompt 31's confirmed scope decision). Drives Home's "Nearby Showrooms"/"Recommended" sections. */
  governorate: IraqGovernorate;
  setGovernorate: (governorate: IraqGovernorate) => void;
}

export const useLocationStore = create<LocationState>()(
  persist(
    (set) => ({
      governorate: 'BAGHDAD',
      setGovernorate: (governorate) => set({ governorate }),
    }),
    {
      name: STORAGE_KEYS.location,
      storage: createJSONStorage(() => AsyncStorage),
    },
  ),
);
