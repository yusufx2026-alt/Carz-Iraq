import { useColorScheme } from 'nativewind';
import { useEffect } from 'react';

import { useThemeStore } from '@/stores/themeStore';

/** Mounted once in the root layout: pushes the persisted theme preference into NativeWind's runtime colorScheme. */
export function useThemeSync() {
  const preference = useThemeStore((state) => state.preference);
  const { setColorScheme } = useColorScheme();

  useEffect(() => {
    setColorScheme(preference);
  }, [preference, setColorScheme]);
}
