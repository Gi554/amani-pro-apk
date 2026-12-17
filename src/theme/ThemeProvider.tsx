import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import {
  darkColors,
  darkTableColors,
  lightColors,
  lightTableColors,
  type ThemeColors,
} from './colors';

export type ColorScheme = 'light' | 'dark';
/** Choix de l'utilisateur. `system` suit le réglage du téléphone. */
export type ThemePreference = ColorScheme | 'system';

export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
}

const themes: Record<'page' | 'table', Record<ColorScheme, Theme>> = {
  page: {
    light: { scheme: 'light', colors: lightColors },
    dark: { scheme: 'dark', colors: darkColors },
  },
  table: {
    light: { scheme: 'light', colors: lightTableColors },
    dark: { scheme: 'dark', colors: darkTableColors },
  },
};

const ThemeContext = createContext<Theme | null>(null);

export interface ThemeProviderProps {
  /** Préférence enregistrée par l'application. Par défaut, suit le téléphone. */
  preference?: ThemePreference;
  children: ReactNode;
}

/** À placer une fois, à la racine. La préférence est conservée par l'appelant. */
export function ThemeProvider({ preference = 'system', children }: ThemeProviderProps) {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const scheme = preference === 'system' ? system : preference;
  return <ThemeContext.Provider value={themes.page[scheme]}>{children}</ThemeContext.Provider>;
}

/** Adapte les couleurs de ce qui est posé sur la table : haut d'écran illustré, appels. */
export function TableSurface({ children }: { children: ReactNode }) {
  const { scheme } = useTheme();
  return <ThemeContext.Provider value={themes.table[scheme]}>{children}</ThemeContext.Provider>;
}

/** Revient aux couleurs de la page, pour une page posée sur la table. */
export function PageSurface({ children }: { children: ReactNode }) {
  const { scheme } = useTheme();
  return <ThemeContext.Provider value={themes.page[scheme]}>{children}</ThemeContext.Provider>;
}

export function useTheme(): Theme {
  const theme = useContext(ThemeContext);
  if (!theme) throw new Error('useTheme doit être appelé sous <ThemeProvider>.');
  return theme;
}

/** Styles dépendants des couleurs. Déclarer `factory` hors du composant. */
export function useThemedStyles<T>(factory: (colors: ThemeColors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [factory, colors]);
}
