import { useThemeColor } from './useThemeColor';

/**
 * Default native-header theming for every area Stack (customer/dealer/admin).
 * Without this, a screen that turns headerShown on (e.g. via its own
 * <Stack.Screen options={{ headerShown: true }}>) falls back to React
 * Navigation's own default header style -- a plain white bar with black
 * text -- regardless of the app's active light/dark theme.
 */
export function useHeaderScreenOptions() {
  const background = useThemeColor('background');
  const foreground = useThemeColor('foreground');

  return {
    headerStyle: { backgroundColor: background },
    headerTintColor: foreground,
    headerTitleStyle: { color: foreground },
    headerShadowVisible: false,
  } as const;
}
