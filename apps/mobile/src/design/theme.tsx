/**
 * Theme: combines the active brand with the phone's light/dark setting.
 * Components call useTheme() and never import colours directly.
 */
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

import { brand, type Brand, type ColorMode, type Palette } from './tokens';

export type Theme = {
  brand: Brand;
  mode: ColorMode;
  colors: Palette;
};

const ThemeContext = createContext<Theme | null>(null);

type ThemeProviderProps = {
  children: ReactNode;
  /** Forces light or dark (tests only). Normally follows the phone's setting. */
  mode?: ColorMode;
};

export function ThemeProvider({ children, mode }: ThemeProviderProps) {
  const systemScheme = useColorScheme();
  const resolvedMode: ColorMode = mode ?? (systemScheme === 'dark' ? 'dark' : 'light');

  const value = useMemo<Theme>(
    () => ({ brand, mode: resolvedMode, colors: brand.palettes[resolvedMode] }),
    [resolvedMode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) {
    throw new Error('useTheme must be used inside <ThemeProvider>');
  }
  return theme;
}
