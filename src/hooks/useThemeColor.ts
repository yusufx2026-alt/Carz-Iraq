import { useColorScheme } from 'nativewind';

import { THEME_COLORS, type ThemeColorToken } from '@/constants/theme-colors';

/** Resolves a design token to a literal color string for native props that can't read CSS variables (icon `color`, ActivityIndicator, ...). Prefer className wherever it's an option. */
export function useThemeColor(token: ThemeColorToken): string {
  const { colorScheme } = useColorScheme();
  return THEME_COLORS[colorScheme ?? 'light'][token];
}
