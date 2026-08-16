import { useColorScheme } from 'nativewind';

import { useThemeStore, type ThemePreference } from '@/stores/themeStore';

interface UseThemeResult {
  /** The user's stored preference, which may be 'system'. */
  preference: ThemePreference;
  /** The actual light/dark currently applied (system resolved to a concrete value). */
  resolvedScheme: 'light' | 'dark';
  setPreference: (preference: ThemePreference) => void;
}

export function useTheme(): UseThemeResult {
  const preference = useThemeStore((state) => state.preference);
  const setPreference = useThemeStore((state) => state.setPreference);
  const { colorScheme } = useColorScheme();

  return {
    preference,
    resolvedScheme: colorScheme ?? 'light',
    setPreference,
  };
}
