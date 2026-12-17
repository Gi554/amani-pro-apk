/** Espacements en dp. */
export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  /** Marge latérale des écrans. */
  gutter: 24,
} as const;

/** Plus droit qu'Amani Patient. */
export const radii = {
  /** Onglet ouvert, compteur. */
  small: 8,
  field: 12,
  /** Bouton, vignette d'initiales, rendez-vous. */
  button: 14,
  bubble: 16,
  /** Haut de la page posée sur la table. */
  page: 22,
} as const;

export const borders = {
  line: 2,
  control: 2,
  focus: 3,
  /** Le fil qui relie les séances. */
  thread: 5,
} as const;

/** Hauteurs minimales en dp : laisser grandir avec le texte, ne jamais les figer. */
export const sizes = {
  touch: 48,
  button: 54,
  /** Action d'une alerte de détresse. */
  alertButton: 64,
  field: 54,
  row: 72,
  tabBar: 80,
  icon: 24,
  monogram: 50,
  badge: 24,
} as const;
