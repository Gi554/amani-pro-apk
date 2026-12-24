/**
 * Source unique des couleurs d'Amani Pro.
 * Aucun code couleur ne doit apparaître dans les composants ou les écrans.
 *
 * Le violet profond agit, le mangue signale ce qui attend une réponse,
 * le rouge est réservé aux alertes de détresse. Aucun dégradé.
 */
export interface ThemeColors {
  /** Texte principal, icônes et traits. */
  ink: string;
  /** Texte secondaire. À poser sur `paper` ou `surface` uniquement. */
  inkMuted: string;
  /** Fond des pages de travail. */
  paper: string;
  /** Surface calme : demandes, notes, bulles reçues. */
  surface: string;
  /** Séance réservée, vignette d'initiales, partie partagée d'un dossier. */
  tint: string;
  onTint: string;
  /** Bouton principal, sélection, prochaine séance. */
  action: string;
  onAction: string;
  /** Filet décoratif entre deux lignes. Ne porte jamais seul une information. */
  line: string;
  /** Contour d'un champ, d'un bouton clair ou d'une case. */
  control: string;
  /** La table de travail : haut d'écran illustré, appels. */
  table: string;
  onTable: string;
  onTableMuted: string;
  /** Ce qui attend une réponse : compteur, demande à confirmer. */
  wait: string;
  onWait: string;
  /** Cerne du compteur, pour le détacher d'un fond clair. */
  waitOutline: string;
  /** Alerte de détresse uniquement. Ne jamais l'utiliser pour une erreur courante. */
  alert: string;
  onAlert: string;
  /** Voile derrière une feuille ou un dialogue. */
  scrim: string;
}

export const lightColors: ThemeColors = {
  ink: '#241F35',
  inkMuted: '#5F5970',
  paper: '#FBFAFC',
  surface: '#EFEDF5',
  tint: '#D9D0F7',
  onTint: '#241F35',
  action: '#3B2596',
  onAction: '#FFFFFF',
  line: '#DAD6E5',
  control: '#857E98',
  table: '#2E2359',
  onTable: '#FFFFFF',
  onTableMuted: '#CFC8E6',
  wait: '#FFB441',
  onWait: '#241F35',
  waitOutline: '#241F35',
  alert: '#BA2538',
  onAlert: '#FFFFFF',
  scrim: '#120A2BAA',
};

export const darkColors: ThemeColors = {
  ink: '#F5F3FA',
  inkMuted: '#CBC6DA',
  paper: '#2B2740',
  surface: '#3A3554',
  tint: '#574B8C',
  onTint: '#F5F3FA',
  action: '#CABFFA',
  onAction: '#241F35',
  line: '#575174',
  control: '#9089AE',
  table: '#3D3270',
  onTable: '#FFFFFF',
  onTableMuted: '#D8D1EE',
  wait: '#FFB441',
  onWait: '#241F35',
  waitOutline: '#241F35',
  alert: '#C62F45',
  onAlert: '#FFFFFF',
  scrim: '#120A2BAA',
};

/**
 * Couleurs de ce qui est posé sur la table : le texte et l'action deviennent blancs.
 * Appliquées par `TableSurface`.
 */
const onTable = (base: ThemeColors, surface: string): ThemeColors => ({
  ...base,
  ink: base.onTable,
  inkMuted: base.onTableMuted,
  paper: base.table,
  surface,
  tint: '#D9D0F7',
  onTint: '#241F35',
  action: '#FFFFFF',
  onAction: '#2E2359',
  line: '#665A9C',
  control: base.onTableMuted,
});

export const lightTableColors: ThemeColors = onTable(lightColors, '#3D3270');
export const darkTableColors: ThemeColors = onTable(darkColors, '#2E2757');

/** Tenue 2027 : la table s'assombrit pour que le pagne ressorte. Le reste ne change pas. */
export const lightTable2027: ThemeColors = { ...lightTableColors, paper: '#241A52', table: '#241A52' };
export const darkTable2027: ThemeColors = { ...darkTableColors, paper: '#251C50', table: '#251C50' };

/** Le pagne 2027. Identique de jour et de nuit. */
export const clothColors = {
  ground: '#3B2596',
  seam: '#2A1A73',
  fringe: '#5A43C4',
  gold: '#FFC65C',
  cream: '#FFF8E8',
} as const;

/** Couleurs du logo d'origine. Ne pas les aligner sur le thème : le logo ne change pas. */
export const logoPalette = {
  violet: '#8064C3',
  lilac: '#9A8FDB',
  orchid: '#DE9BC8',
  sky: '#ACCFF3',
  rose: '#FFB2C0',
  roseDrop: '#F7B2C0',
  roseDot: '#FCBFC9',
  white: '#FFFFFF',
} as const;

/** Objets posés sur la table. Identiques de jour et de nuit. */
export const deskColors = {
  white: '#FFFFFF',
  sheet: '#F4F1FD',
  lavender: '#D9D0F7',
  lilac: '#B9ABF0',
  violet: '#5A43C4',
  violetDeep: '#3B2596',
  mango: '#FFB441',
  ink: '#241F35',
  tea: '#B86A38',
  teaLight: '#F3C9A0',
  straw: '#F7C774',
  wood: '#8A4B2C',
  woodDark: '#6F3920',
  shadow: '#120A2B',
} as const;
