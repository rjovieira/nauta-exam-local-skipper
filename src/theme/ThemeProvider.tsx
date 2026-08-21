import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform, useColorScheme, ViewStyle } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { ColorScheme, Palette, gradients, palettes, sequentialRamp, subjectColors } from './palettes';
import { breakpoints, duration, fontFamily, fontSize, layout, radius, spacing, spring, type } from './tokens';
import type { SubjectKey } from '@/data/subjects';

const THEME_MODE_KEY = '@nauta_theme_mode';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface Theme {
  scheme: ColorScheme;
  isDark: boolean;
  colors: Palette;
  /** Subject accent for the active scheme. */
  subject: (key: string) => string;
  gradient: (name: keyof (typeof gradients)['dark']) => readonly [string, string];
  /** Single-hue ramp for magnitude encoding; `t` is 0-1. */
  ramp: (t: number) => string;
  /** Elevation presets already tuned for the active scheme. */
  shadow: (level: 'sm' | 'md' | 'lg') => ViewStyle;
  glow: (color: string) => ViewStyle;
  /** Translucent tint of any colour, e.g. for soft badge fills. */
  alpha: (color: string, opacity: number) => string;
  spacing: typeof spacing;
  radius: typeof radius;
  fontSize: typeof fontSize;
  fontFamily: typeof fontFamily;
  type: typeof type;
  breakpoints: typeof breakpoints;
  layout: typeof layout;
  duration: typeof duration;
  spring: typeof spring;
}

interface ThemeContextValue {
  theme: Theme;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  /** True once the stored preference has been read, to avoid a flash. */
  hydrated: boolean;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

/** Converts `#RRGGBB` to `rgba()` so soft fills work over any background. */
function withAlpha(color: string, opacity: number): string {
  if (color.startsWith('rgba')) {
    return color.replace(/[\d.]+\)$/, `${opacity})`);
  }
  if (color.startsWith('rgb(')) {
    return color.replace('rgb(', 'rgba(').replace(')', `, ${opacity})`);
  }
  const hex = color.replace('#', '');
  const full = hex.length === 3 ? hex.split('').map((c) => c + c).join('') : hex;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

function buildTheme(scheme: ColorScheme): Theme {
  const colors = palettes[scheme];
  const isDark = scheme === 'dark';

  // Dark surfaces need deeper, more opaque shadows to read at all; light
  // surfaces need softer ones or cards look muddy.
  const shadowColor = isDark ? '#000000' : '#0A1628';
  const shadowOpacities = isDark
    ? { sm: 0.3, md: 0.4, lg: 0.5 }
    : { sm: 0.06, md: 0.1, lg: 0.16 };

  return {
    scheme,
    isDark,
    colors,
    subject: (key: string) =>
      subjectColors[scheme][key as SubjectKey] ?? colors.primary,
    gradient: (name) => gradients[scheme][name] ?? gradients[scheme].primary,
    ramp: (t: number) => {
      const steps = sequentialRamp[scheme];
      const index = Math.round(Math.min(Math.max(t, 0), 1) * (steps.length - 1));
      return steps[index];
    },
    shadow: (level) => {
      const config = {
        sm: { height: 2, radius: 6, elevation: 2 },
        md: { height: 6, radius: 16, elevation: 5 },
        lg: { height: 14, radius: 30, elevation: 10 },
      }[level];
      // react-native-web deprecated the `shadow*` props in favour of the CSS
      // `boxShadow` shorthand; native still wants the discrete props.
      if (Platform.OS === 'web') {
        return {
          boxShadow: `0px ${config.height}px ${config.radius}px ${withAlpha(
            shadowColor,
            shadowOpacities[level],
          )}`,
        } as ViewStyle;
      }
      return {
        shadowColor,
        shadowOffset: { width: 0, height: config.height },
        shadowOpacity: shadowOpacities[level],
        shadowRadius: config.radius,
        elevation: config.elevation,
      };
    },
    glow: (color: string) => {
      const opacity = isDark ? 0.55 : 0.3;
      if (Platform.OS === 'web') {
        return { boxShadow: `0px 0px 16px ${withAlpha(color, opacity)}` } as ViewStyle;
      }
      return {
        shadowColor: color,
        shadowOffset: { width: 0, height: 0 },
        shadowOpacity: opacity,
        shadowRadius: 16,
        elevation: 8,
      };
    },
    alpha: withAlpha,
    spacing,
    radius,
    fontSize,
    fontFamily,
    type,
    breakpoints,
    layout,
    duration,
    spring,
  };
}

const lightTheme = buildTheme('light');
const darkTheme = buildTheme('dark');

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(THEME_MODE_KEY)
      .then((stored) => {
        if (cancelled) return;
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setModeState(stored);
        }
      })
      .catch(() => {
        // A missing preference is not an error — fall back to system.
      })
      .finally(() => {
        if (!cancelled) setHydrated(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(THEME_MODE_KEY, next).catch(() => {
      // Preference is cosmetic; losing it should never surface an error.
    });
  }, []);

  const scheme: ColorScheme =
    mode === 'system' ? (systemScheme === 'light' ? 'light' : 'dark') : mode;

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: scheme === 'dark' ? darkTheme : lightTheme,
      mode,
      setMode,
      hydrated,
    }),
    [scheme, mode, setMode, hydrated],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useThemeContext(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useThemeContext must be used within a ThemeProvider');
  }
  return ctx;
}

/** Primary hook for components: returns the active theme object. */
export function useAppTheme(): Theme {
  return useThemeContext().theme;
}

/**
 * Memoises a StyleSheet factory against the active theme so styles are only
 * rebuilt when the scheme actually changes.
 *
 *   const styles = useThemedStyles(createStyles);
 */
export function useThemedStyles<T>(factory: (theme: Theme) => T): T {
  const theme = useAppTheme();
  return useMemo(() => factory(theme), [theme, factory]);
}
