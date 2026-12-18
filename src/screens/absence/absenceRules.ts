/**
 * Une absence n'existe pas côté serveur : elle se traduit par le retrait des créneaux libres
 * d'une période. Les rendez-vous déjà pris restent : seule la personne qui consulte décide de
 * les déplacer ou de les annuler.
 */
export interface AbsenceRange {
  /** Minuit du premier jour. */
  from: number;
  /** Minuit du dernier jour, compris. */
  to: number;
}

/** Même forme qu'une ligne d'agenda. */
export interface AbsenceItem {
  id: number;
  start: number | null;
  end: number | null;
  /** Vidéo, Audio ou Messages, pour un rendez-vous. */
  mode?: string;
  label?: string;
}

export interface AbsenceCheck {
  range: AbsenceRange;
  /** Créneaux libres à retirer. */
  slots: readonly AbsenceItem[];
  /** Rendez-vous pris pendant la période. */
  meetings: readonly AbsenceItem[];
  /** Toutes les pages de l'agenda ont été lues. Faux : la liste peut manquer des lignes. */
  complete: boolean;
}

export interface AbsenceResult {
  /** Créneaux retirés, confirmés par le serveur. */
  closed: number;
  /** Créneaux restés ouverts ou au résultat incertain. */
  left: number;
}

/** Au-delà, la liste à relire devient trop longue pour être vérifiée d'un coup d'œil. */
export const MAX_DAYS = 60;

const DAY = 86_400_000;

export const dayCount = ({ from, to }: AbsenceRange): number =>
  Math.round((new Date(to).setHours(12) - new Date(from).setHours(12)) / DAY) + 1;

export function checkRange(
  range: AbsenceRange,
  today: number,
): 'order' | 'past' | 'long' | undefined {
  if (range.to < range.from) return 'order';
  if (range.from < today) return 'past';
  if (dayCount(range) > MAX_DAYS) return 'long';
  return undefined;
}

/** Fin de la période, juste avant minuit du jour suivant. */
export const rangeEnd = ({ to }: AbsenceRange): number => {
  const next = new Date(to);
  next.setDate(next.getDate() + 1);
  return next.getTime();
};

/** Une ligne touche la période si elle commence avant sa fin et finit après son début. */
export const inRange = (item: AbsenceItem, range: AbsenceRange): boolean =>
  item.start !== null && item.start < rangeEnd(range) && (item.end ?? item.start) >= range.from;
