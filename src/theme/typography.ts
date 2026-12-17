import type { TextStyle } from 'react-native';

/** Noms déclarés par `fontAssets`. La graisse vient du fichier : ne pas ajouter `fontWeight`. */
export const fontFamilies = {
  body: 'AmaniPro-Body',
  title: 'AmaniPro-Title',
  strong: 'AmaniPro-Strong',
  local: 'AmaniPro-Local',
  localStrong: 'AmaniPro-LocalStrong',
} as const;

type TypeStyle = Required<Pick<TextStyle, 'fontFamily' | 'fontSize' | 'lineHeight'>> &
  Pick<TextStyle, 'letterSpacing'>;

/** Pas d'italique. Rien sous 13. Laisser le réglage de taille du téléphone agir. */
export const typography = {
  /** Heure de la prochaine séance, durée d'un enregistrement. */
  figure: { fontFamily: fontFamilies.strong, fontSize: 56, lineHeight: 62, letterSpacing: -2 },
  /** Titre d'une alerte de détresse. */
  alert: { fontFamily: fontFamilies.title, fontSize: 33, lineHeight: 39, letterSpacing: -0.6 },
  /** Titre d'écran. */
  title: { fontFamily: fontFamilies.title, fontSize: 29, lineHeight: 35, letterSpacing: -0.5 },
  heading: { fontFamily: fontFamilies.title, fontSize: 20, lineHeight: 26 },
  /** Texte d'explication. */
  reading: { fontFamily: fontFamilies.body, fontSize: 17, lineHeight: 25 },
  body: { fontFamily: fontFamilies.body, fontSize: 16, lineHeight: 23 },
  bodyStrong: { fontFamily: fontFamilies.strong, fontSize: 16, lineHeight: 23 },
  button: { fontFamily: fontFamilies.strong, fontSize: 17, lineHeight: 23 },
  caption: { fontFamily: fontFamilies.body, fontSize: 15, lineHeight: 21 },
  captionStrong: { fontFamily: fontFamilies.strong, fontSize: 15, lineHeight: 21 },
  /** Libellé de la barre du bas. */
  tab: { fontFamily: fontFamilies.title, fontSize: 13, lineHeight: 18 },
} as const satisfies Record<string, TypeStyle>;

export type TypographyVariant = keyof typeof typography;

/** Chiffres de même largeur : heures, durées, montants et compteurs restent alignés. */
export const tabularFigures: Pick<TextStyle, 'fontVariant'> = { fontVariant: ['tabular-nums'] };

/** Lettres du fon absentes de Figtree, minuscules et capitales. */
const LOCAL_LETTERS = /[ɖɛɔƉƐƆ]/;

/**
 * Police de remplacement d'un texte en fon, ou `null` si Figtree suffit.
 * Le texte entier change de police, pour ne pas mélanger deux dessins dans un mot.
 */
export const localTextStyle = (
  text: string,
  variant: TypographyVariant,
): { fontFamily: string; letterSpacing: number } | null =>
  LOCAL_LETTERS.test(text)
    ? {
        fontFamily:
          typography[variant].fontFamily === fontFamilies.body
            ? fontFamilies.local
            : fontFamilies.localStrong,
        letterSpacing: 0,
      }
    : null;
