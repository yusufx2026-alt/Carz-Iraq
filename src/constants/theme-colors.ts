/**
 * JS-side mirror of the CSS custom properties in global.css. Keep these two
 * files in sync by hand -- there are only ~15 tokens, and this is
 * significantly simpler than reaching into NativeWind's internals to read a
 * resolved CSS variable at runtime.
 *
 * className styling (`className="text-primary"`) resolves CSS variables
 * automatically and should always be preferred. This file exists only for
 * the few native props that take a literal color and never go through
 * NativeWind's style pipeline: SVG icon `color`, `ActivityIndicator` color,
 * `placeholderTextColor`-style APIs on components NativeWind doesn't
 * interop with, etc. Use useThemeColor() (src/hooks/useThemeColor.ts) to
 * read these rather than importing this file directly.
 */
export const THEME_COLORS = {
  light: {
    background: 'rgb(255, 255, 255)',
    foreground: 'rgb(23, 23, 23)',
    card: 'rgb(255, 255, 255)',
    cardForeground: 'rgb(23, 23, 23)',
    popover: 'rgb(255, 255, 255)',
    popoverForeground: 'rgb(23, 23, 23)',
    primary: 'rgb(220, 38, 38)',
    primaryForeground: 'rgb(255, 255, 255)',
    secondary: 'rgb(245, 245, 245)',
    secondaryForeground: 'rgb(23, 23, 23)',
    muted: 'rgb(245, 245, 245)',
    mutedForeground: 'rgb(115, 115, 115)',
    accent: 'rgb(245, 245, 245)',
    accentForeground: 'rgb(23, 23, 23)',
    destructive: 'rgb(190, 18, 60)',
    destructiveForeground: 'rgb(255, 255, 255)',
    success: 'rgb(22, 163, 74)',
    successForeground: 'rgb(255, 255, 255)',
    warning: 'rgb(245, 158, 11)',
    warningForeground: 'rgb(23, 23, 23)',
    info: 'rgb(37, 99, 235)',
    infoForeground: 'rgb(255, 255, 255)',
    border: 'rgb(229, 229, 229)',
  },
  dark: {
    background: 'rgb(10, 10, 10)',
    foreground: 'rgb(245, 245, 245)',
    card: 'rgb(23, 23, 23)',
    cardForeground: 'rgb(245, 245, 245)',
    popover: 'rgb(23, 23, 23)',
    popoverForeground: 'rgb(245, 245, 245)',
    primary: 'rgb(239, 68, 68)',
    primaryForeground: 'rgb(255, 255, 255)',
    secondary: 'rgb(38, 38, 38)',
    secondaryForeground: 'rgb(245, 245, 245)',
    muted: 'rgb(38, 38, 38)',
    mutedForeground: 'rgb(163, 163, 163)',
    accent: 'rgb(38, 38, 38)',
    accentForeground: 'rgb(245, 245, 245)',
    destructive: 'rgb(244, 63, 94)',
    destructiveForeground: 'rgb(255, 255, 255)',
    success: 'rgb(34, 197, 94)',
    successForeground: 'rgb(10, 10, 10)',
    warning: 'rgb(245, 158, 11)',
    warningForeground: 'rgb(10, 10, 10)',
    info: 'rgb(59, 130, 246)',
    infoForeground: 'rgb(10, 10, 10)',
    border: 'rgb(38, 38, 38)',
  },
} as const;

export type ThemeColorToken = keyof (typeof THEME_COLORS)['light'];
