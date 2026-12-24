import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, useColorScheme } from 'react-native';
import {
  darkColors,
  darkTable2027,
  darkTableColors,
  lightColors,
  lightTable2027,
  lightTableColors,
  type ThemeColors,
} from './colors';
import { seasonAt, type Season } from './season';

export type ColorScheme = 'light' | 'dark';
/** Choix de l'utilisateur. `system` suit le réglage du téléphone. */
export type ThemePreference = ColorScheme | 'system';

export interface Theme {
  scheme: ColorScheme;
  colors: ThemeColors;
  /** Tenue de saison en cours, ou `null`. */
  season: Season | null;
}

type Surfaces = Record<'page' | 'table', Record<ColorScheme, Theme>>;

const surfaces = (season: Season | null, table: Record<ColorScheme, ThemeColors>): Surfaces => ({
  page: {
    light: { scheme: 'light', colors: lightColors, season },
    dark: { scheme: 'dark', colors: darkColors, season },
  },
  table: {
    light: { scheme: 'light', colors: table.light, season },
    dark: { scheme: 'dark', colors: table.dark, season },
  },
});

const everyday = surfaces(null, { light: lightTableColors, dark: darkTableColors });
const seasonal: Record<Season, Surfaces> = {
  '2027': surfaces('2027', { light: lightTable2027, dark: darkTable2027 }),
};
const surfacesOf = (season: Season | null): Surfaces => (season ? seasonal[season] : everyday);

const ThemeContext = createContext<Theme | null>(null);

export interface ThemeProviderProps {
  /** Préférence enregistrée par l'application. Par défaut, suit le téléphone. */
  preference?: ThemePreference;
  /** Par défaut, suit la date du téléphone. `null` retire la tenue, une valeur la force. */
  season?: Season | null;
  children: ReactNode;
}

/** La date est relue au retour dans l'application : la tenue part même si elle est restée ouverte. */
function useCurrentSeason(): Season | null {
  const [season, setSeason] = useState(() => seasonAt(new Date()));
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setSeason(seasonAt(new Date()));
    });
    return () => subscription.remove();
  }, []);
  return season;
}

/** À placer une fois, à la racine. La préférence est conservée par l'appelant. */
export function ThemeProvider({ preference = 'system', season, children }: ThemeProviderProps) {
  const system = useColorScheme() === 'dark' ? 'dark' : 'light';
  const scheme = preference === 'system' ? system : preference;
  const current = useCurrentSeason();
  const { page } = surfacesOf(season === undefined ? current : season);
  return <ThemeContext.Provider value={page[scheme]}>{children}</ThemeContext.Provider>;
}

/** Adapte les couleurs de ce qui est posé sur la table : haut d'écran illustré, appels. */
export function TableSurface({ children }: { children: ReactNode }) {
  const { scheme, season } = useTheme();
  return <ThemeContext.Provider value={surfacesOf(season).table[scheme]}>{children}</ThemeContext.Provider>;
}

/** Revient aux couleurs de la page, pour une page posée sur la table. */
export function PageSurface({ children }: { children: ReactNode }) {
  const { scheme, season } = useTheme();
  return <ThemeContext.Provider value={surfacesOf(season).page[scheme]}>{children}</ThemeContext.Provider>;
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
